-- Cabin trip: database setup for Supabase
-- Paste this whole file into Supabase → SQL Editor → New query → Run.
-- Then set your secret word at the bottom (the last statement) and run that line again.

-- ─────────────────────────────────────────────
-- Tables
-- ─────────────────────────────────────────────

-- The secret join code. No policies = nobody can read it through the API.
create table if not exists trip_secret (
  id int primary key default 1 check (id = 1),
  code text not null
);

-- Everyone who has joined (one row per device/browser). Also holds the RSVP.
create table if not exists members (
  uid uuid primary key default auth.uid(),
  name text not null check (char_length(name) between 1 and 40),
  status text check (status in ('going', 'maybe', 'no')),
  joined_at timestamptz not null default now()
);

-- Practical info (single row)
create table if not exists info (
  id int primary key default 1 check (id = 1),
  name text, start_date date, end_date date, place text, address text,
  map_url text, checkin text, checkout text, cost text, pay_to text, notes text,
  updated_by uuid default auth.uid(),
  updated_at timestamptz not null default now()
);

create table if not exists posts (
  id uuid primary key default gen_random_uuid(),
  author uuid not null default auth.uid() references members(uid) on delete cascade,
  kind text not null default 'update' check (kind in ('update', 'question')),
  body text check (char_length(body) <= 4000),
  image_path text,
  created_at timestamptz not null default now()
);

create table if not exists comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references posts(id) on delete cascade,
  author uuid not null default auth.uid() references members(uid) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);

create table if not exists likes (
  post_id uuid not null references posts(id) on delete cascade,
  author uuid not null default auth.uid() references members(uid) on delete cascade,
  primary key (post_id, author)
);

create table if not exists messages (
  id uuid primary key default gen_random_uuid(),
  author uuid not null default auth.uid() references members(uid) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);

create table if not exists plan (
  id uuid primary key default gen_random_uuid(),
  day date not null,
  time text,
  title text not null check (char_length(title) between 1 and 200),
  note text,
  author uuid not null default auth.uid() references members(uid) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists bring (
  id uuid primary key default gen_random_uuid(),
  item text not null check (char_length(item) between 1 and 200),
  who uuid references members(uid) on delete set null,
  done boolean not null default false,
  author uuid not null default auth.uid() references members(uid) on delete cascade,
  created_at timestamptz not null default now()
);

-- ─────────────────────────────────────────────
-- Joining: a visitor proves they know the trip code once,
-- then their (anonymous) user id is a member.
-- ─────────────────────────────────────────────

create or replace function is_member() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from members where uid = auth.uid());
$$;

-- Wrong guesses are logged so we can limit them
create table if not exists join_attempts (
  id bigserial primary key,
  uid uuid,
  at timestamptz not null default now()
);
alter table join_attempts enable row level security;
create index if not exists join_attempts_at on join_attempts (at);

create or replace function join_trip(trip_code text, display_name text) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return false; end if;
  -- max 5 wrong tries per person per hour, and 100 wrong tries in total per hour
  if (select count(*) from join_attempts where uid = auth.uid() and at > now() - interval '1 hour') >= 5
     or (select count(*) from join_attempts where at > now() - interval '1 hour') >= 100 then
    raise exception 'Too many wrong tries. Wait an hour and try again.';
  end if;
  if not exists (select 1 from trip_secret where code = trip_code) then
    insert into join_attempts (uid) values (auth.uid());
    return false;
  end if;
  insert into members (uid, name) values (auth.uid(), left(trim(display_name), 40))
    on conflict (uid) do update set name = excluded.name;
  return true;
end;
$$;

revoke execute on function join_trip(text, text) from anon, public;
revoke execute on function is_member() from anon, public;
grant execute on function join_trip(text, text) to authenticated;
grant execute on function is_member() to authenticated;

-- ─────────────────────────────────────────────
-- Row level security: only members can read or write anything
-- ─────────────────────────────────────────────

alter table trip_secret enable row level security;
alter table members  enable row level security;
alter table info     enable row level security;
alter table posts    enable row level security;
alter table comments enable row level security;
alter table likes    enable row level security;
alter table messages enable row level security;
alter table plan     enable row level security;
alter table bring    enable row level security;

-- members
drop policy if exists "members read" on members;
create policy "members read" on members for select to authenticated using (is_member());
drop policy if exists "members update self" on members;
create policy "members update self" on members for update to authenticated using (uid = auth.uid()) with check (uid = auth.uid());

-- info: any member can read and edit
drop policy if exists "info read" on info;
create policy "info read" on info for select to authenticated using (is_member());
drop policy if exists "info insert" on info;
create policy "info insert" on info for insert to authenticated with check (is_member());
drop policy if exists "info update" on info;
create policy "info update" on info for update to authenticated using (is_member()) with check (is_member());

-- posts, comments, messages: members read all, write own, delete own
do $$
declare t text;
begin
  foreach t in array array['posts', 'comments', 'messages'] loop
    execute format('drop policy if exists "%1$s read" on %1$I', t);
    execute format('create policy "%1$s read" on %1$I for select to authenticated using (is_member())', t);
    execute format('drop policy if exists "%1$s insert" on %1$I', t);
    execute format('create policy "%1$s insert" on %1$I for insert to authenticated with check (is_member() and author = auth.uid())', t);
    execute format('drop policy if exists "%1$s delete" on %1$I', t);
    execute format('create policy "%1$s delete" on %1$I for delete to authenticated using (author = auth.uid())', t);
  end loop;
end $$;

-- likes: read all, add/remove your own
drop policy if exists "likes read" on likes;
create policy "likes read" on likes for select to authenticated using (is_member());
drop policy if exists "likes insert" on likes;
create policy "likes insert" on likes for insert to authenticated with check (is_member() and author = auth.uid());
drop policy if exists "likes delete" on likes;
create policy "likes delete" on likes for delete to authenticated using (author = auth.uid());

-- plan and bring list: shared, any member can add, edit, tick off or remove
do $$
declare t text;
begin
  foreach t in array array['plan', 'bring'] loop
    execute format('drop policy if exists "%1$s read" on %1$I', t);
    execute format('create policy "%1$s read" on %1$I for select to authenticated using (is_member())', t);
    execute format('drop policy if exists "%1$s insert" on %1$I', t);
    execute format('create policy "%1$s insert" on %1$I for insert to authenticated with check (is_member() and author = auth.uid())', t);
    execute format('drop policy if exists "%1$s update" on %1$I', t);
    execute format('create policy "%1$s update" on %1$I for update to authenticated using (is_member()) with check (is_member())', t);
    execute format('drop policy if exists "%1$s delete" on %1$I', t);
    execute format('create policy "%1$s delete" on %1$I for delete to authenticated using (is_member())', t);
  end loop;
end $$;

-- ─────────────────────────────────────────────
-- Live updates
-- ─────────────────────────────────────────────
do $$
declare t text;
begin
  foreach t in array array['members','info','posts','comments','likes','messages','plan','bring'] loop
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = t) then
      execute format('alter publication supabase_realtime add table %I', t);
    end if;
  end loop;
end $$;

-- ─────────────────────────────────────────────
-- Photo storage (private bucket, members only)
-- ─────────────────────────────────────────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', false, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'image/gif'])
on conflict (id) do nothing;

drop policy if exists "photos read" on storage.objects;
create policy "photos read" on storage.objects for select to authenticated using (bucket_id = 'photos' and public.is_member());
drop policy if exists "photos upload" on storage.objects;
create policy "photos upload" on storage.objects for insert to authenticated with check (bucket_id = 'photos' and public.is_member());
drop policy if exists "photos delete own" on storage.objects;
create policy "photos delete own" on storage.objects for delete to authenticated using (bucket_id = 'photos' and owner_id = auth.uid()::text);

-- ─────────────────────────────────────────────
-- YOUR SECRET WORD: change 'change-me' to something only your friends get.
-- Never commit your real word to GitHub. Set it here in Supabase only.
-- Run this line again any time to change it (people who already joined stay in).
-- ─────────────────────────────────────────────
insert into trip_secret (id, code) values (1, 'change-me')
on conflict (id) do update set code = excluded.code;
