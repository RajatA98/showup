-- Groups are private. Before: any signed-in account could read every group, every
-- invite code, every membership and every profile.

-- Not reachable through the API. Security definer, because a policy on memberships
-- that read memberships directly would call itself.
create schema if not exists private;
grant usage on schema private to authenticated;

create or replace function private.my_group_ids()
returns setof uuid
language sql stable security definer set search_path = ''
as $$ select group_id from public.memberships where user_id = (select auth.uid()) $$;

create or replace function private.my_groupmate_ids()
returns setof uuid
language sql stable security definer set search_path = ''
as $$
  select theirs.user_id
  from public.memberships mine
  join public.memberships theirs on theirs.group_id = mine.group_id
  where mine.user_id = (select auth.uid())
$$;

revoke execute on function private.my_group_ids(), private.my_groupmate_ids() from public, anon;
grant execute on function private.my_group_ids(), private.my_groupmate_ids() to authenticated;

drop policy "members read groups" on public.groups;
create policy "read own groups" on public.groups
  for select to authenticated
  using (id in (select private.my_group_ids()));

drop policy "members read memberships" on public.memberships;
create policy "read memberships of own groups" on public.memberships
  for select to authenticated
  using (group_id in (select private.my_group_ids()));

drop policy "Authenticated users can read profiles" on public.profiles;
create policy "read own and groupmate profiles" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or id in (select private.my_groupmate_ids()));
