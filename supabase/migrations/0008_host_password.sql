-- 0008: host password replaces the recovery phone number (decided Dec 6).
--
-- No phone numbers or SMS anywhere. A host picks a password when creating a family. Supabase
-- Auth needs a login name next to a password, so the app gives the host's account a made-up one,
-- h-<random>@hosts.wanted-ninong.invalid: never shown, never mailed (`.invalid` can never be
-- delivered). On a new phone the host types the family code + password; host_sign_in_name()
-- turns the code into that login name, and the browser signs in with it.
--
-- Everyone else (kids and other grown-ups) gets back in by opening the family link again and
-- waiting for the host to say yes.

-- Lookups per family code (no user, no IP, no password: just the code and the time).
create table public.host_sign_in_tries (
  code text not null,
  at   timestamptz not null default now()
);
create index host_sign_in_tries_code_at on public.host_sign_in_tries (code, at);
alter table public.host_sign_in_tries enable row level security; -- no policies: only the function below
revoke all on public.host_sign_in_tries from anon, authenticated;

-- Family code -> that family's host login name, if the host has set a password; else null.
-- Max 10 lookups per code per hour (TOO_MANY_TRIES), so nobody can hammer one family.
-- Works for an ended season too: a host may want their account back after Jan 6.
create or replace function public.host_sign_in_name(code text)
returns text language plpgsql volatile security definer set search_path = public as $$
declare
  c text := upper(trim(code));
  login text;
begin
  if c is null or c !~ '^[A-Z0-9]{6}$' then return null; end if;

  delete from host_sign_in_tries where at < now() - interval '1 day';
  if (select count(*) from host_sign_in_tries t where t.code = c and t.at > now() - interval '1 hour') >= 10 then
    raise exception 'TOO_MANY_TRIES';
  end if;
  insert into host_sign_in_tries (code) values (c);

  select u.email into login
  from families f
  join auth.users u on u.id = f.host_id
  where f.invite_code = c
    and u.email like '%@hosts.wanted-ninong.invalid'
    and coalesce(u.encrypted_password, '') <> '';
  return login;
end;
$$;

revoke all on function public.host_sign_in_name(text) from public;
grant execute on function public.host_sign_in_name(text) to anon, authenticated;
