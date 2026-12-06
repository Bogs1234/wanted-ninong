-- 0010: a new role, Friend (decided Dec 7). A friend plays exactly like a Relative: spots
-- ninongs and snaps sightings for the kids, never on a watch list.
-- On its own file: Postgres cannot use a new enum value in the transaction that adds it.

alter type public.member_role add value if not exists 'friend';
