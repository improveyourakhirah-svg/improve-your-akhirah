-- Bookmarks and "continue reading" progress for signed-in users.
-- Run once in Supabase → SQL Editor (or with the Supabase CLI). Safe to re-run.
--
-- Row-level security: every policy checks auth.uid(), so a user can only ever see and change their own rows,
-- even though the browser talks to the database directly with the public (publishable) key.

-- ---------------------------------------------------------------- bookmarks

create table if not exists public.bookmarks (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  -- 'quran': ref = '2:255' (surah:verse). 'hadith': ref = 'bukhari:3:45' (book:chapter:hadith number).
  kind        text not null check (kind in ('quran', 'hadith')),
  ref         text not null check (char_length(ref) between 3 and 40),
  -- The page to open, without the language prefix, e.g. '/quran/2#v-255' or '/hadith/bukhari/3/page/2#h-45'.
  path        text not null check (char_length(path) between 2 and 200 and path like '/%'),
  created_at  timestamptz not null default now(),
  unique (user_id, kind, ref)
);

create index if not exists bookmarks_user_created on public.bookmarks (user_id, created_at desc);

alter table public.bookmarks enable row level security;

drop policy if exists "Read own bookmarks" on public.bookmarks;
create policy "Read own bookmarks" on public.bookmarks
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "Add own bookmarks" on public.bookmarks;
create policy "Add own bookmarks" on public.bookmarks
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "Remove own bookmarks" on public.bookmarks;
create policy "Remove own bookmarks" on public.bookmarks
  for delete to authenticated using ((select auth.uid()) = user_id);

-- A generous cap, so one account can't fill the free database.
create or replace function public.limit_bookmarks() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.bookmarks where user_id = new.user_id) >= 2000 then
    raise exception 'bookmark limit reached' using errcode = 'P0001';
  end if;
  return new;
end $$;

drop trigger if exists bookmarks_limit on public.bookmarks;
create trigger bookmarks_limit before insert on public.bookmarks
  for each row execute function public.limit_bookmarks();

-- ---------------------------------------------------------------- reading progress (one row per user and kind)

create table if not exists public.reading_progress (
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind        text not null check (kind in ('quran', 'hadith')),
  ref         text not null check (char_length(ref) between 3 and 40),
  path        text not null check (char_length(path) between 2 and 200 and path like '/%'),
  updated_at  timestamptz not null default now(),
  primary key (user_id, kind)
);

alter table public.reading_progress enable row level security;

drop policy if exists "Read own progress" on public.reading_progress;
create policy "Read own progress" on public.reading_progress
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "Add own progress" on public.reading_progress;
create policy "Add own progress" on public.reading_progress
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "Update own progress" on public.reading_progress;
create policy "Update own progress" on public.reading_progress
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Only signed-in users touch these tables; nobody else gets any access.
revoke all on public.bookmarks, public.reading_progress from anon;
grant select, insert, delete on public.bookmarks to authenticated;
grant select, insert, update on public.reading_progress to authenticated;
