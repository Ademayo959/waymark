-- Goals and goal history for the Waymark dashboard.
-- Every row belongs to one user. Row-level security makes sure a signed-in
-- user can only read and change their own rows; anonymous visitors get nothing.

create table if not exists public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  done_means text check (done_means is null or char_length(done_means) <= 300),
  status text not null default 'active' check (status in ('active', 'done', 'paused')),
  progress smallint not null default 0 check (progress between 0 and 100),
  frequency text check (frequency in ('once', 'weekly', 'monthly')),
  next_checkin_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists goals_user_id_idx on public.goals (user_id, created_at);

create table if not exists public.goal_events (
  id uuid primary key default gen_random_uuid(),
  goal_id uuid not null references public.goals (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  note text not null check (char_length(note) between 1 and 300),
  created_at timestamptz not null default now()
);

create index if not exists goal_events_goal_id_idx on public.goal_events (goal_id, created_at desc);

-- Keep updated_at current.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists goals_set_updated_at on public.goals;
create trigger goals_set_updated_at
  before update on public.goals
  for each row execute function public.set_updated_at();

-- Access control.
alter table public.goals enable row level security;
alter table public.goal_events enable row level security;

revoke all on table public.goals, public.goal_events from anon, authenticated;
grant select, insert, update, delete on table public.goals to authenticated;
grant select, insert, delete on table public.goal_events to authenticated;

drop policy if exists "Users manage their own goals" on public.goals;
create policy "Users manage their own goals"
  on public.goals
  for all
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users manage their own goal events" on public.goal_events;
create policy "Users manage their own goal events"
  on public.goal_events
  for all
  to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.goals g
      where g.id = goal_id and g.user_id = (select auth.uid())
    )
  );
