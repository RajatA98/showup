-- Library backfill, and one Wall of Shame decision per member per week.
-- Apply this in the Supabase SQL editor, or with `supabase db push`, before the
-- app that reads these columns is deployed. Running it again changes nothing.

alter table public.profiles
  add column if not exists timezone text;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'profiles_timezone_length'
      and conrelid = 'public.profiles'::regclass
  ) then
    alter table public.profiles
      add constraint profiles_timezone_length
      check (timezone is null or char_length(timezone) between 1 and 64);
  end if;
end $$;

alter table public.checkins
  add column if not exists backfilled boolean not null default false;

alter table public.wall_cards
  add column if not exists week_start date;

-- One card per member per judged week. Older cards leave week_start null.
-- Postgres treats those nulls as distinct, so existing rows stay valid.
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'wall_cards_user_week_unique'
      and conrelid = 'public.wall_cards'::regclass
  ) then
    alter table public.wall_cards
      add constraint wall_cards_user_week_unique unique (user_id, week_start);
  end if;
end $$;

-- Written for every member when a week is decided, including weeks with no miss.
-- The next cron run sees the row and does not post a second card or reset a streak
-- that the new week has already started.
create table if not exists public.week_closings (
  user_id uuid not null references public.profiles(id) on delete cascade,
  week_start date not null,
  missed boolean not null,
  created_at timestamptz not null default now(),
  primary key (user_id, week_start)
);

alter table public.week_closings enable row level security;
