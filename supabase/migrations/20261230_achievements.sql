-- Supabase migration for Project Operations Daily v6.0.0 Achievement System.
-- The client falls back gracefully to localStorage if this table is not yet created.

create table if not exists public.user_achievements (
  user_id uuid not null references auth.users (id) on delete cascade,
  achievement_id text not null,
  progress integer not null default 0,
  target integer not null default 1,
  unlocked_at timestamptz,
  metadata jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, achievement_id)
);

create index if not exists idx_user_achievements_user_unlocked
  on public.user_achievements (user_id, unlocked_at desc)
  where unlocked_at is not null;

alter table public.user_achievements enable row level security;

drop policy if exists "Users can read own achievements" on public.user_achievements;
create policy "Users can read own achievements"
  on public.user_achievements for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own achievements" on public.user_achievements;
create policy "Users can insert own achievements"
  on public.user_achievements for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own achievements" on public.user_achievements;
create policy "Users can update own achievements"
  on public.user_achievements for update
  using (auth.uid() = user_id);
