-- Remove the four demo Wall of Shame cards inserted by
-- 20261210000003_wall_cards.sql. Those rows were inserted with user_id null.
-- Real cards always set user_id. Running this again deletes nothing.
delete from public.wall_cards
where user_id is null
  and display_name in ('Marcus', 'Priya', 'Tess', 'Jordan');
