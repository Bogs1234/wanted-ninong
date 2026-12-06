-- Phase 1: waiting screen + host approvals.
-- 1. Membership changes go out live (waiting screen flips when approved; host list updates).
--    Realtime respects RLS: you only receive rows memberships_select lets you read.
-- 2. my_membership(fid): your OWN membership in one family, plus the family name and host
--    nickname. Works while pending (families RLS hides the family until approved).
--    Returns nothing for a family you never joined, so it cannot leak other families.

alter publication supabase_realtime add table public.memberships;

create or replace function public.my_membership(fid uuid)
returns table (
  family_id     uuid,
  family_name   text,
  host_nickname text,
  status        public.member_status,
  role          public.member_role,
  is_host       boolean,
  nickname      text
)
language sql stable security definer set search_path = public as $$
  select f.id, f.name,
         (select h.nickname from memberships h where h.family_id = f.id and h.user_id = f.host_id),
         m.status, m.role, m.is_host, m.nickname
  from memberships m
  join families f on f.id = m.family_id
  where m.family_id = fid and m.user_id = auth.uid();
$$;

-- New functions get default execute rights; lock this one down like the others.
revoke execute on function public.my_membership(uuid) from public, anon;
grant execute on function public.my_membership(uuid) to authenticated;
