-- 0011: one person can play several roles in one family (decided Dec 7).
--
-- memberships.roles holds every role you picked, for example {ninong,relative}.
-- Rules (enforced here, not only in the app):
--   * at least one role, no repeats;
--   * Inaanak stays alone: a kid is never also a ninong, relative or friend in the same family,
--     so the kid rules (no location, no safe places) stay simple;
--   * stored in a fixed order: inaanak, ninong, relative, friend.
-- memberships.role is now worked out from roles: the first one, your "main" role. It picks your
-- home screen (a Ninong + Relative lands on the Ninong home, which has the camera button too).
-- Code that asks "can this person do X?" checks roles; role stays for the home screen and labels.
--
-- Only the RPCs write roles (memberships has no update policy, see 0001).

-- Sorts, removes repeats and nulls, and checks the rules above. Raises NO_ROLE / INAANAK_ALONE.
create or replace function public.normalize_roles(rs public.member_role[])
returns public.member_role[] language plpgsql immutable set search_path = public as $$
declare
  ord constant public.member_role[] := array['inaanak', 'ninong', 'relative', 'friend']::public.member_role[];
  res public.member_role[];
begin
  select coalesce(array_agg(d.r order by array_position(ord, d.r)), '{}')
    into res
    from (select distinct u.r from unnest(coalesce(rs, '{}')) as u(r) where u.r is not null) d;
  if cardinality(res) = 0 then raise exception 'NO_ROLE'; end if;
  if 'inaanak' = any (res) and cardinality(res) > 1 then raise exception 'INAANAK_ALONE'; end if;
  return res;
end;
$$;

alter table public.memberships add column roles public.member_role[];
update public.memberships set roles = array[role];
alter table public.memberships alter column roles set not null;
alter table public.memberships add constraint memberships_roles_ok check (roles = public.normalize_roles(roles));

-- role becomes the main role, always roles[1]. (No policy, index or view uses the old column;
-- the functions below that read it are recreated.)
alter table public.memberships drop column role;
alter table public.memberships
  add column role public.member_role not null generated always as (roles[1]) stored;

-- create_family / join_family now take the list. Drop the one-role versions first so the
-- Data API never has two candidates to choose from.
drop function public.create_family(text, text, public.member_role);
drop function public.join_family(text, text, public.member_role);

create function public.create_family(family_name text, my_nickname text, my_roles public.member_role[])
returns uuid language plpgsql security definer set search_path = public as $$
declare fid uuid; rs public.member_role[] := normalize_roles(my_roles);
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  insert into profiles (id) values (auth.uid()) on conflict (id) do nothing;
  insert into families (name, invite_code, host_id)
    values (family_name, new_invite_code(), auth.uid()) returning id into fid;
  insert into memberships (family_id, user_id, roles, is_host, nickname, status)
    values (fid, auth.uid(), rs, true, my_nickname, 'approved');
  return fid;
end;
$$;

create function public.join_family(code text, my_nickname text, my_roles public.member_role[])
returns uuid language plpgsql security definer set search_path = public as $$
declare fid uuid; rs public.member_role[] := normalize_roles(my_roles);
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  select id into fid from families where invite_code = upper(code) and ends_at >= current_date;
  if fid is null then raise exception 'invite not found or season over'; end if;
  insert into profiles (id) values (auth.uid()) on conflict (id) do nothing;
  insert into memberships (family_id, user_id, roles, nickname, status)
    values (fid, auth.uid(), rs, my_nickname, 'pending')
    on conflict (family_id, user_id) do update
      set roles = excluded.roles, nickname = excluded.nickname, status = 'pending'
      where memberships.status in ('declined', 'removed');
  return fid;
end;
$$;

-- Same as 0001, with role checks on the list.
create or replace function public.request_ninong(fid uuid, ninong uuid, inaanak uuid default null)
returns void language plpgsql security definer set search_path = public as $$
declare kid uuid := coalesce(inaanak, auth.uid());
begin
  if not is_member(fid) then raise exception 'not a member'; end if;
  if kid <> auth.uid() and not is_host(fid) then raise exception 'only the host can add for someone else'; end if;
  if not exists (select 1 from memberships where family_id = fid and user_id = kid and 'inaanak' = any (roles) and status = 'approved')
    then raise exception 'not an inaanak here'; end if;
  if not exists (select 1 from memberships where family_id = fid and user_id = ninong and 'ninong' = any (roles) and status = 'approved')
    then raise exception 'not a ninong here'; end if;
  insert into godchild_links (family_id, ninong_id, inaanak_id, requested_by)
    values (fid, ninong, kid, auth.uid())
    on conflict do nothing;
end;
$$;

-- Same as 0007, with role checks on the list.
create or replace function public.add_safe_place(place_label text, at_lat double precision, at_lng double precision,
                                                 radius integer default 300)
returns uuid language plpgsql security definer set search_path = public as $$
declare pid uuid;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  -- Only grown-up ninongs: approved as a ninong somewhere, and never an inaanak (kids give no location).
  if not exists (select 1 from memberships where user_id = auth.uid() and 'ninong' = any (roles) and status = 'approved')
     or exists (select 1 from memberships where user_id = auth.uid() and 'inaanak' = any (roles) and status in ('approved', 'pending'))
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

-- Same as 0002, plus roles. The return type changes, so drop and create.
drop function public.my_membership(uuid);
create function public.my_membership(fid uuid)
returns table (
  family_id     uuid,
  family_name   text,
  host_nickname text,
  status        public.member_status,
  role          public.member_role,
  roles         public.member_role[],
  is_host       boolean,
  nickname      text
)
language sql stable security definer set search_path = public as $$
  select f.id, f.name,
         (select h.nickname from memberships h where h.family_id = f.id and h.user_id = f.host_id),
         m.status, m.role, m.roles, m.is_host, m.nickname
  from memberships m
  join families f on f.id = m.family_id
  where m.family_id = fid and m.user_id = auth.uid();
$$;

-- Same as 0006, plus roles; kid_names / ninong_count read the list.
drop function public.my_families();
create function public.my_families()
returns table (
  family_id      uuid,
  family_name    text,
  status         public.member_status,
  role           public.member_role,
  roles          public.member_role[],
  is_host        boolean,
  nickname       text,
  kid_names      text[],
  ninong_count   integer,
  new_sightings  integer,
  join_requests  integer,
  joined_at      timestamptz
)
language sql stable security definer set search_path = public as $$
  select f.id, f.name, m.status, m.role, m.roles, m.is_host, m.nickname,
         case when m.status = 'approved' and 'ninong' = any (m.roles) then array(
           select k.nickname from godchild_links l
             join memberships k on k.family_id = l.family_id and k.user_id = l.inaanak_id and k.status = 'approved'
            where l.family_id = f.id and l.ninong_id = m.user_id and l.status = 'accepted'
            order by k.created_at) end,
         case when m.status = 'approved' and 'inaanak' = any (m.roles) then (
           select count(*)::int from godchild_links l
             join memberships n on n.family_id = l.family_id and n.user_id = l.ninong_id and n.status = 'approved'
            where l.family_id = f.id and l.inaanak_id = m.user_id and l.status = 'accepted') end,
         case when m.status = 'approved' then (
           select count(*)::int from sightings s
            where s.family_id = f.id and not s.hidden and s.spotter_id <> m.user_id
              and s.photo_path is not null
              and s.created_at > coalesce(
                (select v.seen_at from family_visits v where v.user_id = m.user_id and v.family_id = f.id),
                now() - interval '24 hours')) end,
         case when m.status = 'approved' and m.is_host then (
           select count(*)::int from memberships p where p.family_id = f.id and p.status = 'pending') end,
         m.created_at
  from memberships m
  join families f on f.id = m.family_id
  where m.user_id = auth.uid() and m.status in ('approved', 'pending')
  order by m.created_at;
$$;

-- New and recreated functions get default execute rights; lock them down like the others.
revoke execute on function public.normalize_roles(public.member_role[]) from public, anon;
revoke execute on function public.create_family(text, text, public.member_role[]) from public, anon;
revoke execute on function public.join_family(text, text, public.member_role[]) from public, anon;
revoke execute on function public.my_membership(uuid) from public, anon;
revoke execute on function public.my_families() from public, anon;
grant execute on function public.normalize_roles(public.member_role[]) to authenticated;
grant execute on function public.create_family(text, text, public.member_role[]) to authenticated;
grant execute on function public.join_family(text, text, public.member_role[]) to authenticated;
grant execute on function public.my_membership(uuid) to authenticated;
grant execute on function public.my_families() to authenticated;
