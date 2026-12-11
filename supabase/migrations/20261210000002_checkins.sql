-- Daily check-ins and the private photo bucket.
create table public.checkins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  day date not null,
  type text not null check (type in ('gym', 'rest', 'excuse')),
  photo_path text,
  caption text check (char_length(caption) <= 140),
  excuse_reason text check (excuse_reason in ('sick', 'injured')),
  excuse_note text check (char_length(excuse_note) <= 80),
  excuse_status text check (excuse_status in ('pending', 'approved', 'rejected')),
  decided_by uuid references public.profiles(id) on delete set null,
  hidden boolean not null default false,
  created_at timestamptz not null default now(),
  unique (user_id, day)
);

create index checkins_day_idx on public.checkins (day);

alter table public.checkins enable row level security;

-- Signed-in members can read. Nobody writes directly: all writes go through the server.
create policy "members read checkins"
  on public.checkins for select
  to authenticated
  using (true);

alter publication supabase_realtime add table public.checkins;

-- Private bucket for check-in photos. Path: {user_id}/{uuid}.jpg
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('checkins', 'checkins', false, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "members upload to own folder"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'checkins'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "members view checkin photos"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'checkins');
