-- The Wall of Shame: one card per miss. Public to read, written only by the server.
create table public.wall_cards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  display_name text not null check (char_length(display_name) between 1 and 20),
  day date not null,
  streak_lost int not null check (streak_lost >= 0),
  excuse text not null,
  evidence text not null,
  ruling text not null,
  report_text text not null,
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);

create index wall_cards_created_idx on public.wall_cards (created_at desc);

alter table public.wall_cards enable row level security;

create policy "anyone reads visible cards"
  on public.wall_cards for select
  to anon, authenticated
  using (not hidden);

alter publication supabase_realtime add table public.wall_cards;

-- Seeded cards so the wall is never empty.
insert into public.wall_cards (display_name, day, streak_lost, excuse, evidence, ruling, report_text, created_at) values
  ('Marcus', current_date - 1, 9, 'Sick', 'Thermometer, 98.6', 'Rejected',
   'Filed for sick leave at a normal temperature. Folded on day 9. Not ready for day 10.', now() - interval '20 hours'),
  ('Priya', current_date - 1, 31, 'None', 'None', 'No-show',
   'Priya did not report. No explanation offered. The work continued without Priya.', now() - interval '22 hours'),
  ('Tess', current_date - 2, 17, 'Injured', 'Wrist. No cast.', 'Rejected',
   'Tess claimed injured. The group reviewed the file and was not moved. The streak is gone.', now() - interval '44 hours'),
  ('Jordan', current_date - 2, 4, 'None', 'None', 'No-show',
   'Streak ended by choice. Availability is a skill. Jordan does not have it yet.', now() - interval '46 hours');
