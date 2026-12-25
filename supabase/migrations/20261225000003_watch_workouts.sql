-- Workouts sent by a watch or phone.

alter table public.checkins
  add column source text not null default 'photo'
  check (source in ('photo', 'apple-health', 'health-connect', 'garmin'));

-- One key per member. Only its hash is stored. Disconnecting deletes the row.
create table public.watch_connections (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  token_hash text not null unique,
  created_at timestamptz not null default now(),
  last_used_at timestamptz
);

create table public.imported_workouts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  source text not null check (source in ('apple-health', 'health-connect', 'garmin')),
  activity_type text not null check (char_length(activity_type) between 1 and 40),
  started_at timestamptz not null,
  ended_at timestamptz not null check (ended_at > started_at),
  day date not null,
  checkin_id uuid references public.checkins(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (user_id, started_at)
);
create index imported_workouts_user_day_idx on public.imported_workouts (user_id, day);

-- Server only: row security on, no policies, no grants.
alter table public.watch_connections enable row level security;
alter table public.imported_workouts enable row level security;
revoke all on public.watch_connections, public.imported_workouts from anon, authenticated;
-- Spelled out, because newer Supabase projects no longer grant these by default.
grant select, insert, update, delete
  on public.watch_connections, public.imported_workouts, public.week_closings to service_role;

-- Saves the workout, the check-in and the streak together, or none of them.
-- The profile row is locked first, so two sends at once are handled one at a time.
create or replace function public.record_tracked_workout(
  p_user_id uuid, p_source text, p_activity_type text, p_started_at timestamptz,
  p_ended_at timestamptz, p_day date, p_backfilled boolean, p_caption text
) returns text
language plpgsql security definer set search_path = ''
as $$
declare
  v_import uuid;
  v_checkin uuid;
begin
  perform 1 from public.profiles where id = p_user_id for update;
  if not found then raise exception 'no profile'; end if;

  if exists (select 1 from public.imported_workouts where user_id = p_user_id and started_at = p_started_at) then
    return 'duplicate';
  end if;
  if (select count(*) from public.imported_workouts where user_id = p_user_id and day = p_day) >= 20 then
    return 'daily_limit';
  end if;

  insert into public.imported_workouts (user_id, source, activity_type, started_at, ended_at, day)
  values (p_user_id, p_source, p_activity_type, p_started_at, p_ended_at, p_day)
  returning id into v_import;

  insert into public.checkins (user_id, day, type, source, caption, is_public, backfilled)
  values (p_user_id, p_day, 'gym', p_source, p_caption, false, p_backfilled)
  on conflict (user_id, day) do nothing
  returning id into v_checkin;

  if v_checkin is null then
    update public.imported_workouts
    set checkin_id = (select id from public.checkins where user_id = p_user_id and day = p_day)
    where id = v_import;
    return 'already_posted';
  end if;

  update public.imported_workouts set checkin_id = v_checkin where id = v_import;
  update public.profiles set streak = streak + 1, on_wall = false where id = p_user_id;
  return 'checked_in';
end;
$$;

revoke execute on function public.record_tracked_workout(uuid, text, text, timestamptz, timestamptz, date, boolean, text)
  from public, anon, authenticated;
grant execute on function public.record_tracked_workout(uuid, text, text, timestamptz, timestamptz, date, boolean, text)
  to service_role;
