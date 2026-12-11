-- Gym posts can be made public for the Workouts feed.
alter table public.checkins add column is_public boolean not null default false;
create index checkins_public_idx on public.checkins (created_at desc) where is_public and type = 'gym' and not hidden;

-- Friend groups. A member can be in several.
create table public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 30),
  invite_code text not null unique,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.memberships (
  group_id uuid not null references public.groups(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (group_id, user_id)
);
create index memberships_user_idx on public.memberships (user_id);

alter table public.groups enable row level security;
alter table public.memberships enable row level security;

-- Signed-in members can read. All writes go through the server.
create policy "members read groups" on public.groups for select to authenticated using (true);
create policy "members read memberships" on public.memberships for select to authenticated using (true);

alter publication supabase_realtime add table public.memberships;
