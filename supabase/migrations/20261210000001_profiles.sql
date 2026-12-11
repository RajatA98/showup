create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 20),
  streak int not null default 0,
  rest_used int not null default 0,
  week_start date not null default (date_trunc('week', (now() at time zone 'America/Chicago'))::date),
  on_wall boolean not null default false,
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Authenticated users can read profiles"
  on public.profiles for select to authenticated using (true);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  profile_name text;
begin
  profile_name := left(trim(coalesce(new.raw_user_meta_data->>'display_name', '')), 20);
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(nullif(profile_name, ''), 'Member'));
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

alter publication supabase_realtime add table public.profiles;
