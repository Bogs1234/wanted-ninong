-- 0014: a ninong can post a sighting of himself, on purpose (Dec 7).
--
-- "Pa-huli": he tells his inaanaks where he is, so they can come and say "Huli ka!".
-- Rules:
--   * Only a ninong who is in the game here (approved, Ninong role, at least one accepted link):
--     the same check as for anyone else posting him. Families never mix (rule 1).
--   * Off duty still blocks it (OFF_DUTY): off duty means nobody posts him, him included.
--   * No safe-place check for his own post: it is his choice where he says he is, and his phone's
--     location is not read or counted (nothing goes into sighting_checks).
--   * Same rate limit as every spotter (10 per hour per family).
--   * The post is a normal sighting (spotter_id = ninong_id): it notifies his inaanaks, turns his
--     poster to Spotted, and kids can send "Huli ka!" from it. He can remove it like any photo of him.

create or replace function public.post_sighting(fid uuid, ninong uuid, place text, note_text text default null,
                                                spotter_lat double precision default null,
                                                spotter_lng double precision default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  sid     uuid;
  is_self boolean := ninong = auth.uid();
begin
  if not is_member(fid) then raise exception 'not a member'; end if;
  if not exists (select 1 from memberships where family_id = fid and user_id = ninong and status = 'approved'
                   and 'ninong' = any (roles))
     or not exists (select 1 from godchild_links where family_id = fid and ninong_id = ninong and status = 'accepted')
    then raise exception 'this ninong is not in the game here'; end if;
  if exists (select 1 from ninong_settings where user_id = ninong and off_duty)
    then raise exception 'OFF_DUTY'; end if;
  if (select count(*) from sightings
        where family_id = fid and spotter_id = auth.uid() and created_at > now() - interval '1 hour') >= 10
    then raise exception 'SLOW_DOWN'; end if;
  if not is_self and spotter_lat is not null and spotter_lng is not null then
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
  return sid;
end;
$$;
