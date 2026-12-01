-- Private notes on verses and hadith, and the Khatam (full Quran reading) tracker, for signed-in users.
-- Run once in Supabase → SQL Editor (or with the Supabase CLI), after 20261130000000_bookmarks_and_progress.sql.
-- Safe to re-run.
--
-- Row-level security: every policy checks auth.uid(), so a user can only ever see and change their own rows,
-- even though the browser talks to the database directly with the public (publishable) key.

-- ---------------------------------------------------------------- notes (one per verse or hadith)

create table if not exists public.notes (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  -- Same refs and paths as bookmarks: 'quran' → '2:255', 'hadith' → 'bukhari:3:45'.
  kind        text not null check (kind in ('quran', 'hadith')),
  ref         text not null check (char_length(ref) between 3 and 40),
  path        text not null check (char_length(path) between 2 and 200 and path like '/%'),
  body        text not null check (char_length(btrim(body)) between 1 and 2000),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (user_id, kind, ref)
);

create index if not exists notes_user_updated on public.notes (user_id, updated_at desc);

alter table public.notes enable row level security;

drop policy if exists "Read own notes" on public.notes;
create policy "Read own notes" on public.notes
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "Add own notes" on public.notes;
create policy "Add own notes" on public.notes
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "Edit own notes" on public.notes;
create policy "Edit own notes" on public.notes
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

drop policy if exists "Delete own notes" on public.notes;
create policy "Delete own notes" on public.notes
  for delete to authenticated using ((select auth.uid()) = user_id);

-- A generous cap, so one account can't fill the free database. Editing an existing note is always allowed
-- (an upsert runs this insert trigger even when it ends up updating).
create or replace function public.limit_notes() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.notes where user_id = new.user_id and kind = new.kind and ref = new.ref)
     and (select count(*) from public.notes where user_id = new.user_id) >= 2000 then
    raise exception 'note limit reached' using errcode = 'P0001';
  end if;
  return new;
end $$;

drop trigger if exists notes_limit on public.notes;
create trigger notes_limit before insert on public.notes
  for each row execute function public.limit_notes();

-- ---------------------------------------------------------------- Khatam: one reading of the whole Quran

create table if not exists public.khatams (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  started_at    timestamptz not null default now(),
  -- Set once all 30 juz are read (checked by a trigger below); never cleared.
  completed_at  timestamptz check (completed_at is null or completed_at >= started_at),
  unique (id, user_id)
);

-- One Khatam in progress at a time; finished ones are kept as history.
create unique index if not exists khatams_one_open on public.khatams (user_id) where completed_at is null;
create index if not exists khatams_user_started on public.khatams (user_id, started_at desc);

-- The juz read so far in a Khatam (a row per juz, with when it was ticked).
create table if not exists public.khatam_juz (
  khatam_id  uuid not null,
  user_id    uuid not null default auth.uid(),
  juz        smallint not null check (juz between 1 and 30),
  read_at    timestamptz not null default now(),
  primary key (khatam_id, juz),
  -- The Khatam must belong to the same user; deleting it (or the account) deletes its juz.
  foreign key (khatam_id, user_id) references public.khatams (id, user_id) on delete cascade
);

alter table public.khatams enable row level security;
alter table public.khatam_juz enable row level security;

drop policy if exists "Read own khatams" on public.khatams;
create policy "Read own khatams" on public.khatams
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "Start own khatam" on public.khatams;
create policy "Start own khatam" on public.khatams
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "Finish own khatam" on public.khatams;
create policy "Finish own khatam" on public.khatams
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

drop policy if exists "Read own khatam juz" on public.khatam_juz;
create policy "Read own khatam juz" on public.khatam_juz
  for select to authenticated using ((select auth.uid()) = user_id);

-- Juz can only be ticked or unticked while the Khatam is still in progress, so finished ones stay as they were.
drop policy if exists "Tick own khatam juz" on public.khatam_juz;
create policy "Tick own khatam juz" on public.khatam_juz
  for insert to authenticated with check (
    (select auth.uid()) = user_id
    and exists (select 1 from public.khatams k where k.id = khatam_id and k.user_id = (select auth.uid()) and k.completed_at is null)
  );

drop policy if exists "Untick own khatam juz" on public.khatam_juz;
create policy "Untick own khatam juz" on public.khatam_juz
  for delete to authenticated using (
    (select auth.uid()) = user_id
    and exists (select 1 from public.khatams k where k.id = khatam_id and k.user_id = (select auth.uid()) and k.completed_at is null)
  );

-- A Khatam is finished only when all 30 juz are ticked, and stays finished.
create or replace function public.check_khatam_complete() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if old.completed_at is not null and new.completed_at is distinct from old.completed_at then
    raise exception 'khatam already completed' using errcode = 'P0001';
  end if;
  if old.completed_at is null and new.completed_at is not null
     and (select count(*) from public.khatam_juz where khatam_id = new.id) < 30 then
    raise exception 'khatam not complete' using errcode = 'P0001';
  end if;
  return new;
end $$;

drop trigger if exists khatams_complete on public.khatams;
create trigger khatams_complete before update on public.khatams
  for each row execute function public.check_khatam_complete();

-- A cap on history, so one account can't fill the free database.
create or replace function public.limit_khatams() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.khatams where user_id = new.user_id) >= 1000 then
    raise exception 'khatam limit reached' using errcode = 'P0001';
  end if;
  return new;
end $$;

drop trigger if exists khatams_limit on public.khatams;
create trigger khatams_limit before insert on public.khatams
  for each row execute function public.limit_khatams();

-- Only signed-in users touch these tables; nobody else gets any access. Supabase grants every table to both
-- roles by default, so take that away first; then signed-in users get only what the app needs
-- (on a Khatam, only the finish date can change).
revoke all on public.notes, public.khatams, public.khatam_juz from anon, authenticated;
grant select, insert, update, delete on public.notes to authenticated;
grant select, insert on public.khatams to authenticated;
grant update (completed_at) on public.khatams to authenticated;
grant select, insert, delete on public.khatam_juz to authenticated;
