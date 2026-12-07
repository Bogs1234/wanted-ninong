-- 0013: kids and other grown-ups can pick a password too (decided Dec 7).
--
-- Like the host password (0008): the account gets a made-up login name,
-- p-<random>@players.wanted-ninong.invalid, never shown, never mailed. It is asked after
-- "Ask to join" (can be skipped) and can be set or changed on the profile. On a new phone the
-- player types the family code + their nickname in that family + password;
-- player_sign_in_names() turns code + nickname into login names, and the browser signs in.
-- No personal data: the password only lives in Supabase Auth, never in our tables.

-- Lookups per family code (no user, no IP, no password, no nickname: just the code and the time).
create table public.player_sign_in_tries (
  code text not null,
  at   timestamptz not null default now()
);
create index player_sign_in_tries_code_at on public.player_sign_in_tries (code, at);
alter table public.player_sign_in_tries enable row level security; -- no policies: only the function below
revoke all on public.player_sign_in_tries from anon, authenticated;

-- Family code + nickname -> login names of the players in that family with that nickname
-- (any case, spaces trimmed) who set a password. Nicknames are not unique, so there can be more
-- than one; the browser tries each. Only approved or waiting members of that one family.
-- Max 20 lookups per code per hour (TOO_MANY_TRIES).
create or replace function public.player_sign_in_names(code text, nick text)
returns text[] language plpgsql volatile security definer set search_path = public as $$
declare
  c text := upper(trim(code));
  n text := lower(trim(nick));
  logins text[];
begin
  if c is null or c !~ '^[A-Z0-9]{6}$' or n is null or n = '' then return '{}'; end if;

  delete from player_sign_in_tries where at < now() - interval '1 day';
  if (select count(*) from player_sign_in_tries t where t.code = c and t.at > now() - interval '1 hour') >= 20 then
    raise exception 'TOO_MANY_TRIES';
  end if;
  insert into player_sign_in_tries (code) values (c);

  select coalesce(array_agg(u.email::text), '{}') into logins
  from families f
  join memberships m on m.family_id = f.id
  join auth.users u on u.id = m.user_id
  where f.invite_code = c
    and m.status in ('approved', 'pending')
    and lower(trim(m.nickname)) = n
    and (u.email like '%@players.wanted-ninong.invalid' or u.email like '%@hosts.wanted-ninong.invalid')
    and coalesce(u.encrypted_password, '') <> '';
  return logins;
end;
$$;

revoke all on function public.player_sign_in_names(text, text) from public;
grant execute on function public.player_sign_in_names(text, text) to anon, authenticated;
