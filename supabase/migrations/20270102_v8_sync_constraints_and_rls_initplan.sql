-- Migration: v8.0.0 Supabase constraint sync, ERGO course support & RLS initplan optimization
-- Idempotent migration syncing live schema constraints with Operations Daily v8.0.0 (POD.VER.8.0.0).

-- 1. solver_history_type_check: add 'EE' and 'REL' (34 allowed codes)
ALTER TABLE public.solver_history DROP CONSTRAINT IF EXISTS solver_history_type_check;
ALTER TABLE public.solver_history ADD CONSTRAINT solver_history_type_check
  CHECK (type = ANY (ARRAY[
    'LP','IP','SA','SENSITIVITY','TP','AS','SR','NF','PS',
    'DP','QT','MC','IC','DA','DT','GT','GP','NLP','AHP','STAT',
    'ST','FL','LY','FC','CB','EE','LQ','REL','SS',
    'PE','CE','MS','TS','BE'
  ]::text[]));

-- 2. challenge_solves_track_check: add 7 missing v7/v8 tracks (21 active tracks)
ALTER TABLE public.challenge_solves DROP CONSTRAINT IF EXISTS challenge_solves_track_check;
ALTER TABLE public.challenge_solves ADD CONSTRAINT challenge_solves_track_check
  CHECK (track = ANY (ARRAY[
    'LP','IP','SA','SP',
    'OR2_DP','OR2_ST','OR2_DG','OR2_NL',
    'OM_ST','OM_FL','OM_LY','OM_FC','OM_CB','OM_EE','OM_LQ','OM_REL',
    'ERGO_PE','ERGO_CE','ERGO_MS','ERGO_TS','ERGO_BE'
  ]::text[]));

-- 3. challenge_solves.course generated column: handle ERGO_% cleanly instead of falling through to OR1
ALTER TABLE public.challenge_solves DROP COLUMN IF EXISTS course;
ALTER TABLE public.challenge_solves
  ADD COLUMN course text GENERATED ALWAYS AS (
    CASE
      WHEN track LIKE 'OR2_%' THEN 'OR2'
      WHEN track LIKE 'OM_%' THEN 'OM'
      WHEN track LIKE 'ERGO_%' THEN 'ERGO'
      ELSE 'OR1'
    END
  ) STORED;

-- 4. recompute_leaderboard_stats(): include ERGO in course_live_solves
CREATE OR REPLACE FUNCTION public.recompute_leaderboard_stats(p_user_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_profile record;
  v_tz text := 'UTC';
  v_today date;
  v_today_key text;
  v_month_key text;
  v_week_key text;
  v_public_name text;
  v_total_live integer := 0;
  v_monthly_live integer := 0;
  v_weekly_live integer := 0;
  v_or1 integer := 0;
  v_or2 integer := 0;
  v_om integer := 0;
  v_ergo integer := 0;
  v_active_days integer := 0;
  v_last_active date;
  v_longest integer := 0;
  v_current integer := 0;
begin
  select id, display_name, photo_url, leaderboard_opt_in, leaderboard_display_name, reminder_timezone
    into v_profile
    from public.profiles
   where id = p_user_id;

  if not found then
    return;
  end if;

  begin
    v_today := (now() at time zone coalesce(nullif(btrim(v_profile.reminder_timezone), ''), 'UTC'))::date;
    v_tz := coalesce(nullif(btrim(v_profile.reminder_timezone), ''), 'UTC');
  exception when others then
    v_today := (now() at time zone 'UTC')::date;
    v_tz := 'UTC';
  end;

  v_today_key := to_char(v_today, 'YYYY-MM-DD');
  v_month_key := to_char(v_today, 'YYYY-MM');
  v_week_key  := to_char(v_today, 'IYYY-"W"IW');

  -- Never expose email-derived fallback; use custom alias, profile display_name, or 'Operator'
  v_public_name := left(
    coalesce(
      nullif(btrim(v_profile.leaderboard_display_name), ''),
      nullif(btrim(v_profile.display_name), ''),
      'Operator'
    ),
    40
  );

  select
    count(*)::integer,
    count(*) filter (where to_char(cs.date_key::date, 'YYYY-MM') = v_month_key)::integer,
    count(*) filter (where to_char(cs.date_key::date, 'IYYY-"W"IW') = v_week_key)::integer,
    count(*) filter (where cs.course = 'OR1')::integer,
    count(*) filter (where cs.course = 'OR2')::integer,
    count(*) filter (where cs.course = 'OM')::integer,
    count(*) filter (where cs.course = 'ERGO')::integer
  into
    v_total_live,
    v_monthly_live,
    v_weekly_live,
    v_or1,
    v_or2,
    v_om,
    v_ergo
  from public.challenge_solves cs
  where cs.user_id = p_user_id
    and cs.is_live_solve = true
    and cs.date_key <= v_today_key;

  with distinct_days as (
    select distinct cs.date_key::date as d
    from public.challenge_solves cs
    where cs.user_id = p_user_id
      and cs.is_live_solve = true
      and cs.date_key <= v_today_key
  ),
  islands as (
    select
      d,
      d - (row_number() over (order by d))::integer as grp
    from distinct_days
  ),
  runs as (
    select
      count(*)::integer as run_len,
      max(d) as run_end
    from islands
    group by grp
  )
  select
    coalesce((select count(*)::integer from distinct_days), 0),
    (select max(d) from distinct_days),
    coalesce((select max(run_len) from runs), 0),
    coalesce((
      select run_len
      from runs
      where run_end in (v_today, v_today - 1)
      order by run_end desc
      limit 1
    ), 0)
  into
    v_active_days,
    v_last_active,
    v_longest,
    v_current;

  insert into public.leaderboard_stats (
    user_id,
    display_name,
    photo_url,
    is_public,
    total_live_solves,
    monthly_live_solves,
    month_key,
    weekly_live_solves,
    week_key,
    current_streak,
    longest_streak,
    total_active_days,
    last_active_date_key,
    course_live_solves,
    updated_at
  )
  values (
    p_user_id,
    v_public_name,
    coalesce(v_profile.photo_url, ''),
    coalesce(v_profile.leaderboard_opt_in, true),
    v_total_live,
    v_monthly_live,
    v_month_key,
    v_weekly_live,
    v_week_key,
    v_current,
    v_longest,
    v_active_days,
    case when v_last_active is not null then to_char(v_last_active, 'YYYY-MM-DD') else null end,
    jsonb_build_object('OR1', v_or1, 'OR2', v_or2, 'OM', v_om, 'ERGO', v_ergo),
    now()
  )
  on conflict (user_id) do update set
    display_name = excluded.display_name,
    photo_url = excluded.photo_url,
    is_public = excluded.is_public,
    total_live_solves = excluded.total_live_solves,
    monthly_live_solves = excluded.monthly_live_solves,
    month_key = excluded.month_key,
    weekly_live_solves = excluded.weekly_live_solves,
    week_key = excluded.week_key,
    current_streak = excluded.current_streak,
    longest_streak = excluded.longest_streak,
    total_active_days = excluded.total_active_days,
    last_active_date_key = excluded.last_active_date_key,
    course_live_solves = excluded.course_live_solves,
    updated_at = now();
end;
$function$;

-- 5. visual_history_course_check & visual_history_module_id_check
ALTER TABLE public.visual_history DROP CONSTRAINT IF EXISTS visual_history_course_check;
ALTER TABLE public.visual_history ADD CONSTRAINT visual_history_course_check
  CHECK (course = ANY (ARRAY['OPRE','OPMA','ERGO','OR1','OR2','OM']::text[]));

ALTER TABLE public.visual_history DROP CONSTRAINT IF EXISTS visual_history_module_id_check;
ALTER TABLE public.visual_history ADD CONSTRAINT visual_history_module_id_check
  CHECK (module_id = ANY (ARRAY[
    'optimization-2d','optimization-3d','pert-cpm','network-flow',
    'decision-tree','markov-chain','queueing-sim',
    'fishbone','why-why','rel-chart','facility-layout','vsm',
    'spc-chart','pareto-chart','qc-stats-plot','affinity-relations',
    'tree-pdpc','matrix-prioritization','sipoc-ctq','tpm-oee',
    'niosh-lifting','cognitive-curve','work-study-chart','nasa-tlx','bosh-env'
  ]::text[]));

-- 6. RLS performance (auth_rls_initplan): wrap auth.uid() in (select auth.uid()) and scope TO authenticated
-- public.quiz_history
DROP POLICY IF EXISTS "Users can read own quiz history" ON public.quiz_history;
CREATE POLICY "Users can read own quiz history"
  ON public.quiz_history FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can insert own quiz history" ON public.quiz_history;
CREATE POLICY "Users can insert own quiz history"
  ON public.quiz_history FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can update own quiz history" ON public.quiz_history;
CREATE POLICY "Users can update own quiz history"
  ON public.quiz_history FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can delete own quiz history" ON public.quiz_history;
CREATE POLICY "Users can delete own quiz history"
  ON public.quiz_history FOR DELETE
  TO authenticated
  USING ((select auth.uid()) = user_id);

-- public.user_achievements
DROP POLICY IF EXISTS "Users can read own achievements" ON public.user_achievements;
CREATE POLICY "Users can read own achievements"
  ON public.user_achievements FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can insert own achievements" ON public.user_achievements;
CREATE POLICY "Users can insert own achievements"
  ON public.user_achievements FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can update own achievements" ON public.user_achievements;
CREATE POLICY "Users can update own achievements"
  ON public.user_achievements FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = user_id);

-- public.shared_links
DROP POLICY IF EXISTS "Creators can read own shared links" ON public.shared_links;
CREATE POLICY "Creators can read own shared links"
  ON public.shared_links FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = sender_id);

DROP POLICY IF EXISTS "Creators can delete own shared links" ON public.shared_links;
CREATE POLICY "Creators can delete own shared links"
  ON public.shared_links FOR DELETE
  TO authenticated
  USING ((select auth.uid()) = sender_id);

-- public.direct_shares
DROP POLICY IF EXISTS "Participants can read direct shares" ON public.direct_shares;
CREATE POLICY "Participants can read direct shares"
  ON public.direct_shares FOR SELECT
  TO authenticated
  USING (((select auth.uid()) = recipient_id) OR ((select auth.uid()) = sender_id));

DROP POLICY IF EXISTS "Senders can insert direct shares" ON public.direct_shares;
CREATE POLICY "Senders can insert direct shares"
  ON public.direct_shares FOR INSERT
  TO authenticated
  WITH CHECK (((select auth.uid()) = sender_id) AND (sender_id <> recipient_id));

DROP POLICY IF EXISTS "Recipients can mark read or dismissed" ON public.direct_shares;
CREATE POLICY "Recipients can mark read or dismissed"
  ON public.direct_shares FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = recipient_id)
  WITH CHECK ((select auth.uid()) = recipient_id);

DROP POLICY IF EXISTS "Senders can delete own sent shares" ON public.direct_shares;
CREATE POLICY "Senders can delete own sent shares"
  ON public.direct_shares FOR DELETE
  TO authenticated
  USING ((select auth.uid()) = sender_id);
