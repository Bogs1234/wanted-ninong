-- Wanted: Ninong: initial schema
-- Every table has Row Level Security on. Game-changing writes go through the
-- security-definer functions at the bottom, which check the rules themselves.

create extension if not exists pgcrypto;

-- ───────────────────────── Types ─────────────────────────
create type public.member_role   as enum ('inaanak', 'relative', 'ninong');
create type public.member_status as enum ('pending', 'approved', 'declined', 'removed');
create type public.link_status   as enum ('requested', 'accepted', 'declined');
create type public.catch_status  as enum ('looking', 'huli_sent', 'surrendered');

-- ───────────────────────── Tables ─────────────────────────
create table public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  avatar_kind  text not null default 'buddy' check (avatar_kind in ('photo', 'buddy')),
  avatar_path  text,                    -- 'avatars' bucket: {user_id}/avatar.jpg
  buddy        text not null default 'star'
               check (buddy in ('star', 'tree', 'gift', 'bell', 'snowman')),
  santa_hat    boolean not null default true,
  created_at   timestamptz not null default now()
);

create table public.families (
  id           uuid primary key default gen_random_uuid(),
  name         text not null check (char_length(name) between 2 and 40),
  invite_code  text not null unique,
  host_id      uuid not null references public.profiles (id),
  ends_at      date not null default make_date(extract(year from now())::int + 1, 1, 6),
  created_at   timestamptz not null default now()
);

create table public.memberships (
  family_id    uuid not null references public.families (id) on delete cascade,
  user_id      uuid not null references public.profiles (id) on delete cascade,
  role         public.member_role not null,
  is_host      boolean not null default false,
  nickname     text not null check (char_length(nickname) between 1 and 30),
  status       public.member_status not null default 'pending',
  created_at   timestamptz not null default now(),
  primary key (family_id, user_id)
);
create index on public.memberships (user_id);

-- One row per ninong + inaanak pair in a family. Also holds the catch state.
create table public.godchild_links (
  family_id     uuid not null,
  ninong_id     uuid not null,
  inaanak_id    uuid not null,
  status        public.link_status not null default 'requested',
  requested_by  uuid not null references public.profiles (id),
  catch_status  public.catch_status not null default 'looking',
  huli_sent_at  timestamptz,
  huli_sighting uuid,
  surrendered_at timestamptz,
  created_at    timestamptz not null default now(),
  primary key (family_id, ninong_id, inaanak_id),
  foreign key (family_id, ninong_id)  references public.memberships (family_id, user_id) on delete cascade,
  foreign key (family_id, inaanak_id) references public.memberships (family_id, user_id) on delete cascade,
  check (ninong_id <> inaanak_id)
);

create table public.sightings (
  id           uuid primary key default gen_random_uuid(),
  family_id    uuid not null references public.families (id) on delete cascade,
  ninong_id    uuid not null references public.profiles (id) on delete cascade,
  spotter_id   uuid not null references public.profiles (id) on delete cascade,
  photo_path   text,                    -- 'sightings' bucket: {family_id}/{id}.jpg
  place_name   text not null check (char_length(place_name) between 2 and 80),
  note         text check (char_length(note) <= 200),
  hidden       boolean not null default false,
  created_at   timestamptz not null default now()
);
create index on public.sightings (family_id, created_at desc);
create index on public.sightings (ninong_id, created_at desc);

alter table public.godchild_links
  add constraint godchild_links_huli_sighting_fkey
  foreign key (huli_sighting) references public.sightings (id) on delete set null;

create table public.reactions (
  sighting_id  uuid not null references public.sightings (id) on delete cascade,
  user_id      uuid not null references public.profiles (id) on delete cascade,
  kind         text not null check (kind in ('huli', 'haha')),
  created_at   timestamptz not null default now(),
  primary key (sighting_id, user_id, kind)
);

create table public.ninong_settings (
  user_id      uuid primary key references public.profiles (id) on delete cascade,
  off_duty     boolean not null default false,
  updated_at   timestamptz not null default now()
);

-- Phase 2. Only the owner can read these; checks run inside a function.
create table public.safe_places (
  id           uuid primary key default gen_random_uuid(),
  ninong_id    uuid not null references public.profiles (id) on delete cascade,
  label        text not null check (char_length(label) between 1 and 30),
  lat          double precision not null,
  lng          double precision not null,
  radius_m     integer not null default 300 check (radius_m between 100 and 1000)
);

create table public.push_subscriptions (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references public.profiles (id) on delete cascade,
  endpoint     text not null unique,
  p256dh       text not null,
  auth         text not null,
  created_at   timestamptz not null default now()
);

create table public.reports (
  id           uuid primary key default gen_random_uuid(),
  sighting_id  uuid not null references public.sightings (id) on delete cascade,
  reporter_id  uuid not null references public.profiles (id) on delete cascade,
  reason       text check (char_length(reason) <= 200),
  created_at   timestamptz not null default now(),
  unique (sighting_id, reporter_id)
);

-- ───────────────────────── Helper functions ─────────────────────────
-- security definer so policies can call them without recursive RLS checks.
create or replace function public.is_member(fid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from memberships
    where family_id = fid and user_id = auth.uid() and status = 'approved'
  );
$$;

create or replace function public.is_host(fid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from memberships
    where family_id = fid and user_id = auth.uid() and status = 'approved' and is_host
  );
$$;

create or replace function public.shares_family(other uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select other = auth.uid() or exists (
    select 1
    from memberships me
    join memberships them on them.family_id = me.family_id
    where me.user_id = auth.uid() and me.status = 'approved'
      and them.user_id = other and them.status = 'approved'
  );
$$;

create or replace function public.new_invite_code()
returns text language plpgsql volatile as $$
declare
  alphabet constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; -- no I, L, O, 0, 1
  code text;
begin
  loop
    code := '';
    for i in 1..6 loop
      code := code || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
    end loop;
    exit when not exists (select 1 from families where invite_code = code);
  end loop;
  return code;
end;
$$;

-- ───────────────────────── Row Level Security ─────────────────────────
alter table public.profiles           enable row level security;
alter table public.families           enable row level security;
alter table public.memberships        enable row level security;
alter table public.godchild_links     enable row level security;
alter table public.sightings          enable row level security;
alter table public.reactions          enable row level security;
alter table public.ninong_settings    enable row level security;
alter table public.safe_places        enable row level security;
alter table public.push_subscriptions enable row level security;
alter table public.reports            enable row level security;

-- profiles: see people you share a family with; edit only yourself
create policy profiles_select on public.profiles for select using (public.shares_family(id));
create policy profiles_insert on public.profiles for insert with check (id = auth.uid());
create policy profiles_update on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());

-- families: members read; host renames. Created via create_family().
create policy families_select on public.families for select using (public.is_member(id) or host_id = auth.uid());
create policy families_update on public.families for update using (public.is_host(id)) with check (public.is_host(id));

-- memberships: members see the family list; you always see your own rows.
-- Inserts/approvals go through join_family() / review_member().
create policy memberships_select on public.memberships for select
  using (user_id = auth.uid() or public.is_member(family_id));
-- No direct update policy: use update_my_nickname(), leave_family(), remove_member().

-- godchild_links: members read; changes through functions
create policy links_select on public.godchild_links for select using (public.is_member(family_id));

-- sightings: members read visible ones; the ninong also sees his hidden ones.
-- Insert only through post_sighting(); hide through hide_sighting().
create policy sightings_select on public.sightings for select
  using (public.is_member(family_id) and (not hidden or ninong_id = auth.uid() or public.is_host(family_id)));
create policy sightings_delete_own on public.sightings for delete using (spotter_id = auth.uid());

-- reactions
create policy reactions_select on public.reactions for select
  using (exists (select 1 from sightings s where s.id = sighting_id and public.is_member(s.family_id)));
create policy reactions_insert on public.reactions for insert
  with check (user_id = auth.uid()
    and exists (select 1 from sightings s where s.id = sighting_id and public.is_member(s.family_id)));
create policy reactions_delete on public.reactions for delete using (user_id = auth.uid());

-- personal tables: owner only
create policy ninong_settings_all on public.ninong_settings for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy safe_places_all     on public.safe_places     for all using (ninong_id = auth.uid()) with check (ninong_id = auth.uid());
create policy push_subs_all       on public.push_subscriptions for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- reports: reporter inserts; host reads
create policy reports_insert on public.reports for insert
  with check (reporter_id = auth.uid()
    and exists (select 1 from sightings s where s.id = sighting_id and public.is_member(s.family_id)));
create policy reports_select on public.reports for select
  using (exists (select 1 from sightings s where s.id = sighting_id and public.is_host(s.family_id)));

-- ───────────────────────── Game functions (RPCs) ─────────────────────────

-- Public preview for the invite screen (A1). Reveals only name, host nickname, size.
create or replace function public.family_preview(code text)
returns table (family_id uuid, name text, host_nickname text, players bigint)
language sql stable security definer set search_path = public as $$
  select f.id, f.name,
         (select m.nickname from memberships m where m.family_id = f.id and m.user_id = f.host_id),
         (select count(*) from memberships m where m.family_id = f.id and m.status = 'approved')
  from families f
  where f.invite_code = upper(code) and f.ends_at >= current_date;
$$;

create or replace function public.create_family(family_name text, my_nickname text, my_role public.member_role)
returns uuid language plpgsql security definer set search_path = public as $$
declare fid uuid;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  insert into profiles (id) values (auth.uid()) on conflict (id) do nothing;
  insert into families (name, invite_code, host_id)
    values (family_name, new_invite_code(), auth.uid()) returning id into fid;
  insert into memberships (family_id, user_id, role, is_host, nickname, status)
    values (fid, auth.uid(), my_role, true, my_nickname, 'approved');
  return fid;
end;
$$;

create or replace function public.join_family(code text, my_nickname text, my_role public.member_role)
returns uuid language plpgsql security definer set search_path = public as $$
declare fid uuid;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  select id into fid from families where invite_code = upper(code) and ends_at >= current_date;
  if fid is null then raise exception 'invite not found or season over'; end if;
  insert into profiles (id) values (auth.uid()) on conflict (id) do nothing;
  insert into memberships (family_id, user_id, role, nickname, status)
    values (fid, auth.uid(), my_role, my_nickname, 'pending')
    on conflict (family_id, user_id) do update
      set role = excluded.role, nickname = excluded.nickname, status = 'pending'
      where memberships.status in ('declined', 'removed');
  return fid;
end;
$$;

create or replace function public.review_member(fid uuid, member uuid, approve boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not is_host(fid) then raise exception 'only the host can do this'; end if;
  update memberships
     set status = case when approve then 'approved'::member_status else 'declined'::member_status end
   where family_id = fid and user_id = member and status = 'pending';
end;
$$;

create or replace function public.regenerate_invite_code(fid uuid)
returns text language plpgsql security definer set search_path = public as $$
declare code text;
begin
  if not is_host(fid) then raise exception 'only the host can do this'; end if;
  code := new_invite_code();
  update families set invite_code = code where id = fid;
  return code;
end;
$$;

-- An inaanak (or the host for a kid) says "this is my ninong".
create or replace function public.request_ninong(fid uuid, ninong uuid, inaanak uuid default null)
returns void language plpgsql security definer set search_path = public as $$
declare kid uuid := coalesce(inaanak, auth.uid());
begin
  if not is_member(fid) then raise exception 'not a member'; end if;
  if kid <> auth.uid() and not is_host(fid) then raise exception 'only the host can add for someone else'; end if;
  if not exists (select 1 from memberships where family_id = fid and user_id = kid and role = 'inaanak' and status = 'approved')
    then raise exception 'not an inaanak here'; end if;
  if not exists (select 1 from memberships where family_id = fid and user_id = ninong and role = 'ninong' and status = 'approved')
    then raise exception 'not a ninong here'; end if;
  insert into godchild_links (family_id, ninong_id, inaanak_id, requested_by)
    values (fid, ninong, kid, auth.uid())
    on conflict do nothing;
end;
$$;

-- The ninong accepts (or declines) the challenge for some or all pending requests.
create or replace function public.answer_challenge(fid uuid, accept boolean, inaanaks uuid[] default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not is_member(fid) then raise exception 'not a member'; end if;
  update godchild_links
     set status = case when accept then 'accepted'::link_status else 'declined'::link_status end
   where family_id = fid and ninong_id = auth.uid() and status = 'requested'
     and (inaanaks is null or inaanak_id = any (inaanaks));
end;
$$;

-- Distance in metres (haversine), used for safe places.
create or replace function public.distance_m(lat1 double precision, lng1 double precision,
                                             lat2 double precision, lng2 double precision)
returns double precision language sql immutable as $$
  select 2 * 6371000 * asin(sqrt(
    power(sin(radians(lat2 - lat1) / 2), 2) +
    cos(radians(lat1)) * cos(radians(lat2)) * power(sin(radians(lng2 - lng1) / 2), 2)));
$$;

-- Spotter posts a sighting. spotter_lat/lng are optional, used ONLY to check safe
-- places, and are never stored.
create or replace function public.post_sighting(fid uuid, ninong uuid, place text, note_text text default null,
                                                spotter_lat double precision default null,
                                                spotter_lng double precision default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare sid uuid;
begin
  if not is_member(fid) then raise exception 'not a member'; end if;
  if ninong = auth.uid() then raise exception 'you cannot spot yourself'; end if;
  if not exists (select 1 from godchild_links where family_id = fid and ninong_id = ninong and status = 'accepted')
    then raise exception 'this ninong is not in the game here'; end if;
  if exists (select 1 from ninong_settings where user_id = ninong and off_duty)
    then raise exception 'OFF_DUTY'; end if;
  if spotter_lat is not null and spotter_lng is not null and exists (
       select 1 from safe_places sp where sp.ninong_id = ninong
         and distance_m(sp.lat, sp.lng, spotter_lat, spotter_lng) <= sp.radius_m)
    then raise exception 'SAFE_PLACE'; end if;
  if (select count(*) from sightings
        where family_id = fid and spotter_id = auth.uid() and created_at > now() - interval '1 hour') >= 10
    then raise exception 'SLOW_DOWN'; end if;
  insert into sightings (family_id, ninong_id, spotter_id, place_name, note)
    values (fid, ninong, auth.uid(), place, nullif(trim(note_text), ''))
    returning id into sid;
  return sid;   -- client then uploads the photo to sightings/{fid}/{sid}.jpg and calls set_sighting_photo
end;
$$;

create or replace function public.set_sighting_photo(sid uuid, path text)
returns void language plpgsql security definer set search_path = public as $$
begin
  update sightings set photo_path = path
   where id = sid and spotter_id = auth.uid() and path = family_id::text || '/' || id::text || '.jpg';
end;
$$;

create or replace function public.hide_sighting(sid uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  update sightings set hidden = true
   where id = sid and (ninong_id = auth.uid() or is_host(family_id));
end;
$$;

-- Inaanak: "Huli ka, Ninong!" Needs a visible sighting from the last 24 hours.
create or replace function public.send_huli(fid uuid, ninong uuid)
returns void language plpgsql security definer set search_path = public as $$
declare sid uuid;
begin
  select id into sid from sightings
   where family_id = fid and ninong_id = ninong and not hidden and created_at > now() - interval '24 hours'
   order by created_at desc limit 1;
  if sid is null then raise exception 'NO_RECENT_SIGHTING'; end if;
  update godchild_links
     set catch_status = 'huli_sent', huli_sent_at = now(), huli_sighting = sid
   where family_id = fid and ninong_id = ninong and inaanak_id = auth.uid()
     and status = 'accepted' and catch_status = 'looking';
  if not found then raise exception 'nothing to send'; end if;
end;
$$;

-- Ninong surrenders to some or all inaanaks who sent huli.
create or replace function public.surrender(fid uuid, inaanaks uuid[] default null)
returns integer language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  update godchild_links
     set catch_status = 'surrendered', surrendered_at = now()
   where family_id = fid and ninong_id = auth.uid() and catch_status = 'huli_sent'
     and (inaanaks is null or inaanak_id = any (inaanaks));
  get diagnostics n = row_count;
  return n;
end;
$$;

create or replace function public.update_my_nickname(fid uuid, nick text)
returns void language plpgsql security definer set search_path = public as $$
begin
  update memberships set nickname = nick where family_id = fid and user_id = auth.uid();
end;
$$;

create or replace function public.leave_family(fid uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from families where id = fid and host_id = auth.uid())
    then raise exception 'the host cannot leave; hand over or delete the family'; end if;
  update memberships set status = 'removed' where family_id = fid and user_id = auth.uid();
end;
$$;

create or replace function public.remove_member(fid uuid, member uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not is_host(fid) then raise exception 'only the host can do this'; end if;
  if member = auth.uid() then raise exception 'the host cannot remove themselves'; end if;
  update memberships set status = 'removed' where family_id = fid and user_id = member;
end;
$$;

-- Host hides a member's own photo (falls back to their Christmas buddy).
-- The Edge Function 'cleanup' deletes the stored file with the service role.
create or replace function public.remove_member_picture(fid uuid, member uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not is_host(fid) then raise exception 'only the host can do this'; end if;
  if not exists (select 1 from memberships where family_id = fid and user_id = member)
    then raise exception 'not in this family'; end if;
  update profiles set avatar_kind = 'buddy' where id = member;
end;
$$;

-- Lock down: only signed-in users may call the game functions.
revoke execute on all functions in schema public from public, anon;
grant execute on all functions in schema public to authenticated;
-- The invite preview is called right after anonymous sign-in, so authenticated is enough.

-- ───────────────────────── Storage ─────────────────────────
insert into storage.buckets (id, name, public) values
  ('avatars', 'avatars', false),
  ('sightings', 'sightings', false)
on conflict (id) do nothing;

-- avatars/{user_id}/avatar.jpg
create policy avatars_read on storage.objects for select to authenticated
  using (bucket_id = 'avatars' and public.shares_family(((storage.foldername(name))[1])::uuid));
create policy avatars_write on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy avatars_update on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy avatars_delete on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

-- sightings/{family_id}/{sighting_id}.jpg
create policy sightings_read on storage.objects for select to authenticated
  using (bucket_id = 'sightings' and public.is_member(((storage.foldername(name))[1])::uuid));
create policy sightings_write on storage.objects for insert to authenticated
  with check (bucket_id = 'sightings' and public.is_member(((storage.foldername(name))[1])::uuid));

-- ───────────────────────── Realtime ─────────────────────────
alter publication supabase_realtime add table public.sightings, public.godchild_links;
