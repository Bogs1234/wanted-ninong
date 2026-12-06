-- Phase 7: polish.
-- 1. Host "Remove picture" is per family. Before, remove_member_picture() changed the
--    person's profile, so a host in family A changed their picture in family B too
--    (families never mix). Now it sets memberships.picture_hidden in that family only:
--    there they show their Christmas buddy, and the photo file can't be read through that
--    family. The host can undo it with restore_member_picture().
-- 2. remove_member(): only approved/pending members, never the family's host.
-- 3. Safe places: write-only coordinates, server-side check, counted location checks (below).

-- 1. Per-family picture hide
alter table public.memberships add column picture_hidden boolean not null default false;

-- Can the caller read this person's profile photo? Yourself, or someone you share an
-- approved family with where the host has not hidden their picture.
create or replace function public.can_see_picture(other uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select other = auth.uid() or exists (
    select 1
    from memberships me
    join memberships them on them.family_id = me.family_id
    where me.user_id = auth.uid() and me.status = 'approved'
      and them.user_id = other and them.status = 'approved' and not them.picture_hidden
  );
$$;

drop policy if exists avatars_read on storage.objects;
create policy avatars_read on storage.objects for select to authenticated
  using (bucket_id = 'avatars' and public.can_see_picture(((storage.foldername(name))[1])::uuid));

create or replace function public.remove_member_picture(fid uuid, member uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not is_host(fid) then raise exception 'only the host can do this'; end if;
  update memberships set picture_hidden = true
   where family_id = fid and user_id = member and status = 'approved';
  if not found then raise exception 'not in this family'; end if;
end;
$$;

create or replace function public.restore_member_picture(fid uuid, member uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not is_host(fid) then raise exception 'only the host can do this'; end if;
  update memberships set picture_hidden = false
   where family_id = fid and user_id = member and status = 'approved';
  if not found then raise exception 'not in this family'; end if;
end;
$$;

-- 2. remove_member: scoped to this family, never the host.
create or replace function public.remove_member(fid uuid, member uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not is_host(fid) then raise exception 'only the host can do this'; end if;
  if member = auth.uid() or exists (select 1 from families where id = fid and host_id = member)
    then raise exception 'the host cannot remove themselves'; end if;
  update memberships set status = 'removed'
   where family_id = fid and user_id = member and status in ('approved', 'pending');
  if not found then raise exception 'not in this family'; end if;
end;
$$;

-- 3. Safe places (D3), decided Dec 6:
--    - Checked on the server only, inside post_sighting. The spotter's location is never stored,
--      and a safe place's coordinates never leave the database.
--    - Coordinates are rounded to 3 decimals (about 100 m) when saved, radius 300..1000 m.
--    - Write-only: nobody can read lat/lng, not even the owner. The owner sees id, label, radius.
--      Changes go through add_safe_place() / remove_safe_place(). Max 3 per person.
--    - Every location check counts in sighting_checks (no coordinates), max 10 per spotter per
--      hour, checked BEFORE the safe-place test, so nobody can probe for his home.
--      A safe-place hit returns NULL instead of raising: an exception would roll back the
--      counted check. The app shows the SAFE_PLACE message for a NULL id.
--    - The app never asks kids (inaanaks) for location; if a spotter says no, the post goes through.

alter table public.safe_places drop constraint if exists safe_places_radius_m_check;
alter table public.safe_places add constraint safe_places_radius_m_check check (radius_m between 300 and 1000);
alter table public.safe_places alter column radius_m set default 300;

drop policy if exists safe_places_all on public.safe_places;
create policy safe_places_select_own on public.safe_places for select using (ninong_id = auth.uid());
revoke all on public.safe_places from anon, authenticated;
grant select (id, ninong_id, label, radius_m) on public.safe_places to authenticated;

create table public.sighting_checks (
  id          bigint generated always as identity primary key,
  spotter_id  uuid not null references public.profiles (id) on delete cascade,
  created_at  timestamptz not null default now()
);
create index sighting_checks_spotter_time on public.sighting_checks (spotter_id, created_at);
alter table public.sighting_checks enable row level security;
-- No policies: only post_sighting() writes and reads it.
revoke all on public.sighting_checks from anon, authenticated;

create or replace function public.add_safe_place(place_label text, at_lat double precision, at_lng double precision,
                                                 radius integer default 300)
returns uuid language plpgsql security definer set search_path = public as $$
declare pid uuid;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  -- Only grown-up ninongs: approved as a ninong somewhere, and never an inaanak (kids give no location).
  if not exists (select 1 from memberships where user_id = auth.uid() and role = 'ninong' and status = 'approved')
     or exists (select 1 from memberships where user_id = auth.uid() and role = 'inaanak' and status in ('approved', 'pending'))
    then raise exception 'NINONGS_ONLY'; end if;
  if at_lat is null or at_lng is null or at_lat not between -90 and 90 or at_lng not between -180 and 180
    then raise exception 'bad location'; end if;
  if char_length(trim(coalesce(place_label, ''))) not between 1 and 30 then raise exception 'bad label'; end if;
  if (select count(*) from safe_places where ninong_id = auth.uid()) >= 3 then raise exception 'TOO_MANY_PLACES'; end if;
  insert into profiles (id) values (auth.uid()) on conflict (id) do nothing;
  insert into safe_places (ninong_id, label, lat, lng, radius_m)
    values (auth.uid(), trim(place_label), round(at_lat::numeric, 3), round(at_lng::numeric, 3),
            least(greatest(coalesce(radius, 300), 300), 1000))
    returning id into pid;
  return pid;
end;
$$;

create or replace function public.remove_safe_place(pid uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  delete from safe_places where id = pid and ninong_id = auth.uid();
end;
$$;

-- post_sighting (same signature). Changes: counted location checks + NULL on a safe-place hit.
create or replace function public.post_sighting(fid uuid, ninong uuid, place text, note_text text default null,
                                                spotter_lat double precision default null,
                                                spotter_lng double precision default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare sid uuid;
begin
  if not is_member(fid) then raise exception 'not a member'; end if;
  if ninong = auth.uid() then raise exception 'you cannot spot yourself'; end if;
  if not exists (select 1 from memberships where family_id = fid and user_id = ninong and status = 'approved')
     or not exists (select 1 from godchild_links where family_id = fid and ninong_id = ninong and status = 'accepted')
    then raise exception 'this ninong is not in the game here'; end if;
  if exists (select 1 from ninong_settings where user_id = ninong and off_duty)
    then raise exception 'OFF_DUTY'; end if;
  if (select count(*) from sightings
        where family_id = fid and spotter_id = auth.uid() and created_at > now() - interval '1 hour') >= 10
    then raise exception 'SLOW_DOWN'; end if;
  if spotter_lat is not null and spotter_lng is not null then
    if (select count(*) from sighting_checks
          where spotter_id = auth.uid() and created_at > now() - interval '1 hour') >= 10
      then raise exception 'SLOW_DOWN'; end if;
    insert into sighting_checks (spotter_id) values (auth.uid());
    if exists (select 1 from safe_places sp where sp.ninong_id = ninong
                 and distance_m(sp.lat, sp.lng, spotter_lat, spotter_lng) <= sp.radius_m)
      then return null; end if;   -- SAFE_PLACE (not raised, so the check above stays counted)
  end if;
  insert into sightings (family_id, ninong_id, spotter_id, place_name, note)
    values (fid, ninong, auth.uid(), trim(place), nullif(trim(note_text), ''))
    returning id into sid;
  return sid;   -- client then uploads the photo to sightings/{fid}/{sid}.jpg and calls set_sighting_photo
end;
$$;

-- Old checks are useless after an hour: clear them daily.
select cron.schedule('sighting-checks-cleanup', '17 3 * * *',
  $$delete from public.sighting_checks where created_at < now() - interval '1 day'$$);

revoke execute on function public.add_safe_place(text, double precision, double precision, integer) from public, anon;
grant execute on function public.add_safe_place(text, double precision, double precision, integer) to authenticated;
revoke execute on function public.remove_safe_place(uuid) from public, anon;
grant execute on function public.remove_safe_place(uuid) to authenticated;

revoke execute on function public.can_see_picture(uuid) from public, anon;
grant execute on function public.can_see_picture(uuid) to authenticated;
revoke execute on function public.restore_member_picture(uuid, uuid) from public, anon;
grant execute on function public.restore_member_picture(uuid, uuid) to authenticated;
