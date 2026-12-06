-- 0009: explicit table grants (found Dec 6 on the first push to the hosted project).
--
-- New hosted Supabase projects no longer let the Data API roles reach new tables in `public`
-- without an explicit GRANT; local did, so 0001-0008 never needed one. Without these, every
-- direct table read in the app (feed, member lists, posters) is refused on the hosted project.
--
-- Row Level Security still decides WHICH rows anyone sees or changes: these grants only open the
-- door that the policies in 0001-0008 then guard. Same as what local ran and was tested with,
-- except `anon` (nobody signed in) gets nothing: everyone in the app is signed in, at least
-- anonymously, which is the `authenticated` role.
--
-- Tables kept closed on purpose stay closed (their own migrations revoke them again below):
-- push_outbox (0005), safe_places (0007: only id/ninong_id/label/radius_m readable),
-- sighting_checks (0007), host_sign_in_tries (0008).
--
-- From now on, every new table needs its own grant in its migration (local config sets
-- `auto_expose_new_tables = false` so local behaves like hosted).

grant select, insert, update, delete on
  public.families,
  public.family_visits,
  public.godchild_links,
  public.memberships,
  public.ninong_settings,
  public.profiles,
  public.push_subscriptions,
  public.reactions,
  public.reports,
  public.sightings
to authenticated;

-- Column-level read on safe places, exactly as 0007 meant it (no coordinates, owner included).
grant select (id, ninong_id, label, radius_m) on public.safe_places to authenticated;

grant usage, select on all sequences in schema public to authenticated;

-- The push Edge Function and pg_cron use the server role, which skips RLS but still needs grants.
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;

-- Nobody signed out reads or writes any table.
revoke all on all tables in schema public from anon;
revoke all on all sequences in schema public from anon;

-- Closed tables stay closed to app users.
revoke all on public.push_outbox, public.sighting_checks, public.host_sign_in_tries from authenticated;
