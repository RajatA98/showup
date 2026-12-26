-- The Wall of Shame is for members. Nothing in the app is readable without an account.
-- Before: anyone holding the public key, signed in or not, could read visible cards.

drop policy "anyone reads visible cards" on public.wall_cards;

create policy "members read visible cards"
  on public.wall_cards for select
  to authenticated
  using (not hidden);
