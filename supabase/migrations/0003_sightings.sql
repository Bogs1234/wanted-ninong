-- Phase 3: sightings.
-- 1. Sighting photos follow the sighting's own visibility. Before, any member could sign
--    the photo of a HIDDEN sighting if they knew its path (they get the id from realtime).
--    Now a photo is readable only if the caller can see its sighting row (sightings RLS:
--    members see visible posts; that ninong and the host also see hidden ones).
-- 2. Uploads only to the exact path of your own sighting that has no photo yet.
-- 3. post_sighting: the ninong must still be an approved member here (he can leave), and the
--    place name is trimmed. Everything else is unchanged.
-- 4. dismiss_reports(sid): the host clears reports on a post they looked at and kept.

-- 1 + 2. Storage policies for sightings/{family_id}/{sighting_id}.jpg
drop policy if exists sightings_read on storage.objects;
create policy sightings_read on storage.objects for select to authenticated
  using (
    bucket_id = 'sightings'
    and exists (select 1 from public.sightings s where s.photo_path = name)
  );

drop policy if exists sightings_write on storage.objects;
create policy sightings_write on storage.objects for insert to authenticated
  with check (
    bucket_id = 'sightings'
    and exists (
      select 1 from public.sightings s
      where s.spotter_id = auth.uid()
        and s.photo_path is null
        and name = s.family_id::text || '/' || s.id::text || '.jpg'
    )
  );

-- 3. post_sighting (same signature, so existing grants stay)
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
  if spotter_lat is not null and spotter_lng is not null and exists (
       select 1 from safe_places sp where sp.ninong_id = ninong
         and distance_m(sp.lat, sp.lng, spotter_lat, spotter_lng) <= sp.radius_m)
    then raise exception 'SAFE_PLACE'; end if;
  if (select count(*) from sightings
        where family_id = fid and spotter_id = auth.uid() and created_at > now() - interval '1 hour') >= 10
    then raise exception 'SLOW_DOWN'; end if;
  insert into sightings (family_id, ninong_id, spotter_id, place_name, note)
    values (fid, ninong, auth.uid(), trim(place), nullif(trim(note_text), ''))
    returning id into sid;
  return sid;   -- client then uploads the photo to sightings/{fid}/{sid}.jpg and calls set_sighting_photo
end;
$$;

-- 4. Host keeps a reported post: clear its reports.
create or replace function public.dismiss_reports(sid uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from sightings where id = sid and is_host(family_id))
    then raise exception 'only the host can do this'; end if;
  delete from reports where sighting_id = sid;
end;
$$;

revoke execute on function public.dismiss_reports(uuid) from public, anon;
grant execute on function public.dismiss_reports(uuid) to authenticated;
