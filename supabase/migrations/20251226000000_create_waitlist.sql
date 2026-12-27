-- Waitlist signups for the Waymark marketing site.
-- The site uses the public (anon/publishable) key, so access is locked down
-- with grants + row-level security: anon can INSERT these columns and nothing else.

create table if not exists public.waitlist (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  first_goal text,
  created_at timestamptz not null default now(),

  constraint waitlist_email_lowercase check (email = lower(email)),
  constraint waitlist_email_format check (
    char_length(email) <= 254 and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'
  ),
  constraint waitlist_first_goal_length check (
    first_goal is null or char_length(first_goal) <= 200
  )
);

create unique index if not exists waitlist_email_key on public.waitlist (email);

alter table public.waitlist enable row level security;

-- Remove Supabase's default table privileges, then grant only what's needed.
revoke all on table public.waitlist from anon, authenticated;
grant insert (email, first_goal) on table public.waitlist to anon;

drop policy if exists "Anyone can join the waitlist" on public.waitlist;
create policy "Anyone can join the waitlist"
  on public.waitlist
  for insert
  to anon
  with check (true);

-- No SELECT/UPDATE/DELETE policies: signups are only readable from the
-- Supabase dashboard or with the service-role key.
