-- Phase 5: notifications (web push).
--
-- Flow: a game change -> trigger below -> pg_net POST (the "database webhook") -> Edge Function
-- `push`. The function works out who gets what (docs/spec.md §9), always within ONE family,
-- writes one push_outbox row per person, then sends the rows that are due.
-- Quiet hours (10 PM-7 AM Manila): rows wait with send_after = 7 AM; a pg_cron job calls the
-- function at 7 AM Manila to send them. Before sending, each row is checked again, so a post
-- hidden overnight ("Not me") or a Huli ka that was undone never goes out.
--
-- Config lives in Vault (never in this file): 'push_url' (the function URL as seen from the
-- database) and 'push_secret' (shared with the function as PUSH_WEBHOOK_SECRET). Without them
-- the triggers do nothing, and game actions never fail because of alerts.

create extension if not exists pg_net with schema extensions;
create extension if not exists pg_cron;

-- ───────────────────────── Subscriptions ─────────────────────────
-- Saved only through save_push_subscription(), which checks the endpoint belongs to a real
-- browser push service. Users may still read and delete their own rows ("Turn off alerts").
drop policy if exists push_subs_all on public.push_subscriptions;
create policy push_subs_select on public.push_subscriptions for select using (user_id = auth.uid());
create policy push_subs_delete on public.push_subscriptions for delete using (user_id = auth.uid());
create index if not exists push_subscriptions_user_idx on public.push_subscriptions (user_id);

create or replace function public.save_push_subscription(sub_endpoint text, sub_p256dh text, sub_auth text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  if sub_endpoint is null or char_length(sub_endpoint) > 1000
     or sub_endpoint !~ '^https://(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|[a-z0-9-]+(\.[a-z0-9-]+)*\.push\.apple\.com|[a-z0-9-]+(\.[a-z0-9-]+)*\.notify\.windows\.com)/'
    then raise exception 'BAD_PUSH_ENDPOINT'; end if;
  if char_length(coalesce(sub_p256dh, '')) not between 40 and 200 or char_length(coalesce(sub_auth, '')) not between 10 and 100
    then raise exception 'BAD_PUSH_KEYS'; end if;
  insert into profiles (id) values (auth.uid()) on conflict (id) do nothing;
  -- One phone, one owner: a shared phone that switches players moves the subscription.
  delete from push_subscriptions where endpoint = sub_endpoint;
  insert into push_subscriptions (user_id, endpoint, p256dh, auth)
    values (auth.uid(), sub_endpoint, sub_p256dh, sub_auth);
end;
$$;
revoke execute on function public.save_push_subscription(text, text, text) from public, anon;
grant execute on function public.save_push_subscription(text, text, text) to authenticated;

-- ───────────────────────── Outbox ─────────────────────────
-- Written and read only by the push function (service role). No client policies.
create table public.push_outbox (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references public.profiles (id) on delete cascade,
  family_id   uuid not null references public.families (id) on delete cascade,
  kind        text not null check (kind in ('sighting', 'huli', 'surrender', 'ninong_request', 'join_request', 'approved')),
  ref_id      uuid,          -- sighting (sighting, huli), inaanak (ninong_request), new member (join_request)
  title       text not null,
  body        text not null,
  url         text not null,
  tag         text,
  send_after  timestamptz not null default now(),
  sent_at     timestamptz,
  dropped     boolean not null default false,
  created_at  timestamptz not null default now()
);
create index push_outbox_due_idx on public.push_outbox (send_after) where sent_at is null and not dropped;
alter table public.push_outbox enable row level security;
revoke all on public.push_outbox from anon, authenticated;

-- Claims the rows due at `at`. Rows that no longer make sense are dropped instead:
-- the person left the family, the post was hidden, the Huli ka was undone or answered,
-- the request was answered.
create or replace function public.push_take_due(at timestamptz default now())
returns table (id bigint, user_id uuid, family_id uuid, kind text, title text, body text, url text, tag text)
language plpgsql security definer set search_path = public as $$
begin
  update push_outbox o set dropped = true
   where o.sent_at is null and not o.dropped and o.send_after <= at
     and (
       not exists (select 1 from memberships m
                    where m.family_id = o.family_id and m.user_id = o.user_id and m.status = 'approved')
       or (o.kind = 'sighting' and not exists (
             select 1 from sightings s where s.id = o.ref_id and s.family_id = o.family_id and not s.hidden))
       or (o.kind = 'huli' and not exists (
             select 1 from godchild_links l
              where l.family_id = o.family_id and l.ninong_id = o.user_id
                and l.huli_sighting = o.ref_id and l.catch_status = 'huli_sent'))
       or (o.kind = 'ninong_request' and not exists (
             select 1 from godchild_links l
              where l.family_id = o.family_id and l.ninong_id = o.user_id
                and l.inaanak_id = o.ref_id and l.status = 'requested'))
       or (o.kind = 'join_request' and not exists (
             select 1 from memberships m
              where m.family_id = o.family_id and m.user_id = o.ref_id and m.status = 'pending'))
     );

  -- Housekeeping: keep a few days for troubleshooting only.
  delete from push_outbox o where o.created_at < at - interval '7 days';

  return query
  update push_outbox o set sent_at = at
   where o.id in (select x.id from push_outbox x
                   where x.sent_at is null and not x.dropped and x.send_after <= at
                   order by x.id
                   for update skip locked)
  returning o.id, o.user_id, o.family_id, o.kind, o.title, o.body, o.url, o.tag;
end;
$$;
revoke execute on function public.push_take_due(timestamptz) from public, anon, authenticated;
grant execute on function public.push_take_due(timestamptz) to service_role;

-- ───────────────────────── Webhooks ─────────────────────────
-- POST a body to the push function. Never raises: alerts must not break the game.
create or replace function public.push_call(payload jsonb)
returns void language plpgsql security definer set search_path = public, extensions as $$
declare
  fn_url text;
  fn_secret text;
begin
  select decrypted_secret into fn_url    from vault.decrypted_secrets where name = 'push_url';
  select decrypted_secret into fn_secret from vault.decrypted_secrets where name = 'push_secret';
  if fn_url is null or fn_secret is null then return; end if;
  perform net.http_post(
    url := fn_url,
    body := payload,
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-push-secret', fn_secret),
    timeout_milliseconds := 8000
  );
exception when others then
  raise warning 'push_call failed: %', sqlerrm;
end;
$$;
revoke execute on function public.push_call(jsonb) from public, anon, authenticated;

-- Same shape as a Supabase database webhook: { type, table, record, old_record }.
create or replace function public.push_webhook()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform push_call(jsonb_build_object(
    'type', tg_op,
    'table', tg_table_name,
    'record', to_jsonb(new),
    'old_record', case when tg_op = 'UPDATE' then to_jsonb(old) end));
  return null;
end;
$$;
revoke execute on function public.push_webhook() from public, anon, authenticated;

-- New sighting: only once the photo is attached (C2 inserts the row first, and deletes it
-- if the upload fails), never on insert.
create trigger push_sighting_photo
  after update of photo_path on public.sightings
  for each row
  when (old.photo_path is null and new.photo_path is not null and not new.hidden)
  execute function public.push_webhook();

-- Inaanak request (insert) and Huli ka / Surrender (catch_status changes).
create trigger push_link_request
  after insert on public.godchild_links
  for each row when (new.status = 'requested')
  execute function public.push_webhook();
create trigger push_link_catch
  after update of catch_status on public.godchild_links
  for each row when (old.catch_status is distinct from new.catch_status)
  execute function public.push_webhook();

-- Join request (new, or a re-join after declined/removed) and Approved.
create trigger push_member_join
  after insert on public.memberships
  for each row when (new.status = 'pending')
  execute function public.push_webhook();
create trigger push_member_status
  after update of status on public.memberships
  for each row when (old.status is distinct from new.status and new.status in ('pending', 'approved'))
  execute function public.push_webhook();

-- 7 AM Manila (23:00 UTC, no daylight saving): send what waited through quiet hours.
select cron.schedule('push-morning', '0 23 * * *', $$ select public.push_call('{"flush": true}'::jsonb) $$);
