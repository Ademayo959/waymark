-- Check-in chat, per-goal modes, more frequencies and push subscriptions.
-- Run after 20251227000000_create_goals.sql. Safe to run more than once.

-- Goals: more frequencies, a mode per goal, and when we last sent a reminder.
alter table public.goals drop constraint if exists goals_frequency_check;
alter table public.goals
  add constraint goals_frequency_check
  check (frequency in ('once', 'daily', 'weekly', 'monthly', 'quarterly', 'yearly'));

alter table public.goals
  add column if not exists mode text not null default 'normal';
alter table public.goals drop constraint if exists goals_mode_check;
alter table public.goals
  add constraint goals_mode_check check (mode in ('soft', 'normal', 'strict'));

alter table public.goals add column if not exists last_notified_at timestamptz;

create index if not exists goals_due_idx
  on public.goals (next_checkin_at)
  where status = 'active' and next_checkin_at is not null;

-- One chat per goal. `role` is who wrote the message.
create table if not exists public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  goal_id uuid not null references public.goals (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null check (char_length(content) between 1 and 4000),
  created_at timestamptz not null default now()
);

create index if not exists chat_messages_goal_idx on public.chat_messages (goal_id, created_at);

-- Browser push subscriptions, one row per device.
create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  endpoint text not null check (char_length(endpoint) <= 1000),
  p256dh text not null check (char_length(p256dh) <= 200),
  auth text not null check (char_length(auth) <= 100),
  created_at timestamptz not null default now(),
  unique (user_id, endpoint)
);

-- Access control. Users only see and change their own rows. The daily
-- reminder job uses the secret key on the server, which bypasses RLS.
alter table public.chat_messages enable row level security;
alter table public.push_subscriptions enable row level security;

revoke all on table public.chat_messages, public.push_subscriptions from anon, authenticated;
grant select, insert on table public.chat_messages to authenticated;
grant select, insert, update, delete on table public.push_subscriptions to authenticated;

drop policy if exists "Users read and write their own chat" on public.chat_messages;
create policy "Users read and write their own chat"
  on public.chat_messages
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

drop policy if exists "Users manage their own push subscriptions" on public.push_subscriptions;
create policy "Users manage their own push subscriptions"
  on public.push_subscriptions
  for all
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- The user's time zone when they last set a schedule, so reminders written
-- by the server use their local date.
alter table public.goals add column if not exists timezone text check (timezone is null or char_length(timezone) <= 64);
