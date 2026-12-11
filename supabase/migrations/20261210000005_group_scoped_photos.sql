-- Check-ins and their photos are now private to the poster's groups.
-- Before: any signed-in member could read every check-in and open every photo.

drop policy "members read checkins" on public.checkins;

create policy "read own and group checkins" on public.checkins
  for select to authenticated
  using (
    user_id = (select auth.uid())
    or exists (
      select 1
      from public.memberships mine
      join public.memberships theirs on theirs.group_id = mine.group_id
      where mine.user_id = (select auth.uid())
        and theirs.user_id = checkins.user_id
    )
  );

-- Photo links are created by the server only, after it has checked who is asking.
drop policy "members view checkin photos" on storage.objects;
