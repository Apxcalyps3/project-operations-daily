-- Supabase migration for Project Operations Daily v6.0.0 Send & Share System.
-- Mode A: public.shared_links (short-code links served through api/share-get.js).
-- Mode B: public.direct_shares (user-to-user inbox with strict participant RLS).

create table if not exists public.shared_links (
  code text primary key,
  kind text not null check (kind in ('SOLVER', 'VISUAL', 'QUIZ')),
  mode text not null check (mode in ('TRY_IT', 'WITH_SOLUTION', 'VISUAL_SNAPSHOT', 'CHALLENGE_FRIEND', 'REVIEW_SNAPSHOT')),
  course text not null default 'GENERAL',
  title text not null default '',
  note text not null default '',
  sender_id uuid references auth.users (id) on delete set null,
  sender_name text not null default 'Operator',
  payload jsonb not null,
  payload_bytes integer not null default 0,
  view_count integer not null default 0,
  expires_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_shared_links_sender_created
  on public.shared_links (sender_id, created_at desc);

create index if not exists idx_shared_links_expires
  on public.shared_links (expires_at)
  where expires_at is not null;

alter table public.shared_links enable row level security;

-- Public reads are mediated through api/share-get.js (checks expiry and hides sender_id).
drop policy if exists "Creators can read own shared links" on public.shared_links;
create policy "Creators can read own shared links"
  on public.shared_links for select
  using (auth.uid() = sender_id);

drop policy if exists "Creators can delete own shared links" on public.shared_links;
create policy "Creators can delete own shared links"
  on public.shared_links for delete
  using (auth.uid() = sender_id);

create table if not exists public.direct_shares (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references auth.users (id) on delete cascade,
  sender_name text not null default 'Operator',
  recipient_id uuid not null references auth.users (id) on delete cascade,
  recipient_name text not null default 'Operator',
  kind text not null check (kind in ('SOLVER', 'VISUAL', 'QUIZ')),
  mode text not null check (mode in ('TRY_IT', 'WITH_SOLUTION', 'VISUAL_SNAPSHOT', 'CHALLENGE_FRIEND', 'REVIEW_SNAPSHOT')),
  course text not null default 'GENERAL',
  title text not null default '',
  note text not null default '',
  payload jsonb not null,
  is_read boolean not null default false,
  is_dismissed boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_direct_shares_recipient
  on public.direct_shares (recipient_id, is_dismissed, created_at desc);

create index if not exists idx_direct_shares_sender
  on public.direct_shares (sender_id, created_at desc);

alter table public.direct_shares enable row level security;

drop policy if exists "Participants can read direct shares" on public.direct_shares;
create policy "Participants can read direct shares"
  on public.direct_shares for select
  using (auth.uid() = recipient_id or auth.uid() = sender_id);

drop policy if exists "Senders can insert direct shares" on public.direct_shares;
create policy "Senders can insert direct shares"
  on public.direct_shares for insert
  with check (auth.uid() = sender_id and sender_id <> recipient_id);

drop policy if exists "Recipients can mark read or dismissed" on public.direct_shares;
create policy "Recipients can mark read or dismissed"
  on public.direct_shares for update
  using (auth.uid() = recipient_id)
  with check (auth.uid() = recipient_id);

drop policy if exists "Senders can delete own sent shares" on public.direct_shares;
create policy "Senders can delete own sent shares"
  on public.direct_shares for delete
  using (auth.uid() = sender_id);
