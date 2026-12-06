-- Phase 6: many families + hiding rules (E1, E2, D3).
-- 1. family_visits: when you last opened each family (owner only). Drives the "1 new sighting"
--    badge in the family switcher. Written only through mark_family_seen().
-- 2. my_families(): your OWN families for the switcher (E2) and the "We know you!" card (E1).
--    Always filtered on auth.uid(); counts and names only for families where you are approved.
-- 3. set_off_duty(on): the ninong's "Off duty muna" switch (D3), one row per person, so it
--    follows him into every family.

create table public.family_visits (
  user_id    uuid not null references public.profiles (id) on delete cascade,
  family_id  uuid not null references public.families (id) on delete cascade,
  seen_at    timestamptz not null default now(),
  primary key (user_id, family_id)
);
alter table public.family_visits enable row level security;
create policy family_visits_select_own on public.family_visits for select using (user_id = auth.uid());
-- No insert/update/delete policies: only mark_family_seen() writes.

create or replace function public.mark_family_seen(fid uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not is_member(fid) then return; end if;  -- pending / outsiders: nothing to mark
  insert into family_visits (user_id, family_id, seen_at) values (auth.uid(), fid, now())
    on conflict (user_id, family_id) do update set seen_at = excluded.seen_at;
end;
$$;

-- One row per family you are approved in or waiting for. Never another person's row.
--   kid_names     : for a ninong, the inaanaks who accepted links with him (approved members)
--   ninong_count  : for an inaanak, how many ninongs accepted
--   new_sightings : visible posts since your last visit (not your own); no visit yet = last 24h
--   join_requests : pending members, host only
-- All of these are null while you are pending.
create or replace function public.my_families()
returns table (
  family_id      uuid,
  family_name    text,
  status         public.member_status,
  role           public.member_role,
  is_host        boolean,
  nickname       text,
  kid_names      text[],
  ninong_count   integer,
  new_sightings  integer,
  join_requests  integer,
  joined_at      timestamptz
)
language sql stable security definer set search_path = public as $$
  select f.id, f.name, m.status, m.role, m.is_host, m.nickname,
         case when m.status = 'approved' and m.role = 'ninong' then array(
           select k.nickname from godchild_links l
             join memberships k on k.family_id = l.family_id and k.user_id = l.inaanak_id and k.status = 'approved'
            where l.family_id = f.id and l.ninong_id = m.user_id and l.status = 'accepted'
            order by k.created_at) end,
         case when m.status = 'approved' and m.role = 'inaanak' then (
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

create or replace function public.set_off_duty(is_off boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  insert into profiles (id) values (auth.uid()) on conflict (id) do nothing;
  insert into ninong_settings (user_id, off_duty, updated_at) values (auth.uid(), is_off, now())
    on conflict (user_id) do update set off_duty = excluded.off_duty, updated_at = now();
end;
$$;

-- New functions get default execute rights; lock them down like the others.
revoke execute on function public.mark_family_seen(uuid) from public, anon;
revoke execute on function public.my_families() from public, anon;
revoke execute on function public.set_off_duty(boolean) from public, anon;
grant execute on function public.mark_family_seen(uuid) to authenticated;
grant execute on function public.my_families() to authenticated;
grant execute on function public.set_off_duty(boolean) to authenticated;
