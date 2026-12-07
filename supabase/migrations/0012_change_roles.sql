-- 0012: a member changes their own roles (and nickname) in one family after joining (Dec 7).
--
-- Rules:
--   * Only an approved member, only their own row, only this family (rules 1 and 6).
--   * Same list rules as joining (normalize_roles: at least one, Inaanak alone).
--   * Anyone can switch, Inaanak <-> grown-up roles included, with no new approval.
--   * A challenged Ninong keeps Ninong: once a kid has asked him (a link 'requested' or
--     'accepted', caught or not), he can't drop the Ninong role here. Raises NINONG_CHALLENGED.
--     He can still add or drop Relative / Friend, and go off duty or leave the family as before.
--   * Adding Ninong puts nobody on a watch list: the kids still ask and he still accepts (rule 4).
--   * Dropping Inaanak ends that kid's hunts here: their open requests and uncaught links are
--     deleted (send_huli doesn't check roles). Deleting also makes push_take_due drop queued
--     request / Huli ka alerts. Catches they already made (surrendered) stay.
--   * post_sighting now also checks the Ninong role, so an ex-ninong can't be spotted.
--   * No push is sent: the push triggers fire on link insert and catch_status only.

create or replace function public.update_my_roles(fid uuid, my_roles public.member_role[], nick text)
returns void language plpgsql security definer set search_path = public as $$
declare
  rs  public.member_role[] := normalize_roles(my_roles);
  cur public.member_role[];
  n   text := trim(coalesce(nick, ''));
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  select roles into cur from memberships
   where family_id = fid and user_id = auth.uid() and status = 'approved'
   for update;
  if cur is null then raise exception 'not a member'; end if;
  if char_length(n) not between 1 and 30 then raise exception 'bad nickname'; end if;

  if 'ninong' = any (cur) and not ('ninong' = any (rs)) and exists (
       select 1 from godchild_links
        where family_id = fid and ninong_id = auth.uid() and status in ('requested', 'accepted'))
    then raise exception 'NINONG_CHALLENGED'; end if;

  update memberships set roles = rs, nickname = n
   where family_id = fid and user_id = auth.uid();

  if 'inaanak' = any (cur) and not ('inaanak' = any (rs)) then
    delete from godchild_links
     where family_id = fid and inaanak_id = auth.uid()
       and (status = 'requested' or (status = 'accepted' and catch_status <> 'surrendered'));
  end if;
end;
$$;

-- post_sighting (same as 0007) plus: the person must still be a Ninong here.
create or replace function public.post_sighting(fid uuid, ninong uuid, place text, note_text text default null,
                                                spotter_lat double precision default null,
                                                spotter_lng double precision default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare sid uuid;
begin
  if not is_member(fid) then raise exception 'not a member'; end if;
  if ninong = auth.uid() then raise exception 'you cannot spot yourself'; end if;
  if not exists (select 1 from memberships where family_id = fid and user_id = ninong and status = 'approved'
                   and 'ninong' = any (roles))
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
  return sid;
end;
$$;

revoke execute on function public.update_my_roles(uuid, public.member_role[], text) from public, anon;
grant execute on function public.update_my_roles(uuid, public.member_role[], text) to authenticated;
