-- Phase 4: catching.
-- 1. send_huli: only approved members may call it, and the ninong must still be in the family.
--    Before, anyone signed in got NO_RECENT_SIGHTING vs another error, which told them whether
--    a ninong in another family was seen in the last 24 hours.
-- 2. hide_sighting (ninong "Not me!" in D2, or host "Hide post" in A4): a "Huli ka!" that was
--    sent from the hidden post goes back to "looking", so those kids can catch him again from
--    another sighting. Surrendered catches are never undone.

-- 1.
create or replace function public.send_huli(fid uuid, ninong uuid)
returns void language plpgsql security definer set search_path = public as $$
declare sid uuid;
begin
  if not is_member(fid) then raise exception 'not a member'; end if;
  if not exists (select 1 from memberships where family_id = fid and user_id = ninong and status = 'approved')
    then raise exception 'this ninong is not in the game here'; end if;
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

-- 2.
create or replace function public.hide_sighting(sid uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  update sightings set hidden = true
   where id = sid and (ninong_id = auth.uid() or is_host(family_id));
  if not found then return; end if;

  -- Game rule: a Huli ka sent from a hidden post doesn't count any more.
  update godchild_links
     set catch_status = 'looking', huli_sent_at = null, huli_sighting = null
   where huli_sighting = sid and catch_status = 'huli_sent';
end;
$$;
