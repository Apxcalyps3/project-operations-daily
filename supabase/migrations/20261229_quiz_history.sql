-- Optional Supabase migration for Project Operations Daily v6.0.0 Quiz History.
-- The client falls back gracefully to localStorage if this table is not yet created.

create table if not exists public.quiz_history (
  id text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  test_type text not null default 'MIXED',
  score integer not null default 0,
  total integer not null default 0,
  percentage integer not null default 0,
  elapsed_seconds integer not null default 0,
  topic_ids text[] not null default '{}',
  payload jsonb not null default '{}'::jsonb,
  completed_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists idx_quiz_history_user_completed
  on public.quiz_history (user_id, completed_at desc);

alter table public.quiz_history enable row level security;

drop policy if exists "Users can read own quiz history" on public.quiz_history;
create policy "Users can read own quiz history"
  on public.quiz_history for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own quiz history" on public.quiz_history;
create policy "Users can insert own quiz history"
  on public.quiz_history for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own quiz history" on public.quiz_history;
create policy "Users can update own quiz history"
  on public.quiz_history for update
  using (auth.uid() = user_id);

drop policy if exists "Users can delete own quiz history" on public.quiz_history;
create policy "Users can delete own quiz history"
  on public.quiz_history for delete
  using (auth.uid() = user_id);
