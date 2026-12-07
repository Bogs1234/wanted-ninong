# Data model

The real schema is `supabase/migrations/0001_init.sql`. This page explains it.

## Tables

| Table | One row per | Key columns |
|---|---|---|
| `profiles` | person (= Supabase auth user) | `avatar_kind` photo/buddy, `avatar_path`, `buddy`, `santa_hat` |
| `families` | family game | `name`, `invite_code` (6 chars), `host_id`, `ends_at` (Jan 6) |
| `memberships` | person in a family | `roles` (list of inaanak/ninong/relative/friend; an inaanak is always alone; kept sorted in that order, `0011`), `role` = main role = `roles[1]` (worked out by the database, never written), `is_host`, `nickname`, `status` pending/approved/declined/removed, `picture_hidden` (host hid their photo in this family only, `0007`) |
| `godchild_links` | ninong + inaanak pair in a family | `status` requested/accepted/declined, `catch_status` looking/huli_sent/surrendered, timestamps |
| `sightings` | photo post | `family_id`, `ninong_id`, `spotter_id`, `photo_path`, `place_name`, `note`, `hidden` |
| `reactions` | person + sighting + kind | `kind` huli/haha |
| `ninong_settings` | ninong | `off_duty` |
| `safe_places` | ninong's safe place (max 3) | `label`, `radius_m` (300–1000); `lat`/`lng` rounded to ~100 m and **write-only**: nobody can read them, not even the owner (column grants, `0007`) |
| `sighting_checks` | one location check by a spotter | `spotter_id`, `created_at`, no coordinates; caps checks at 10/hour; no client access (`0007`) |
| `push_subscriptions` | device | web push endpoint + keys; saved only via `save_push_subscription` (`0005`) |
| `push_outbox` | alert to one person | `kind`, `family_id`, `ref_id`, `title`/`body`/`url`/`tag`, `send_after`, `sent_at`, `dropped`; service role only (`0005`) |
| `reports` | report of a post | read by the host |
| `family_visits` | person + family | `seen_at`: when you last opened that family (switcher "new sighting" badge); owner read only, written by `mark_family_seen` (`0006`) |

```
profiles 1─* memberships *─1 families
memberships (ninong) 1─* godchild_links *─1 memberships (inaanak)   [same family]
families 1─* sightings ; profiles (ninong, spotter) 1─* sightings
```

**Why nickname lives on memberships:** the same person is "Ninong Jun" in one family and
"Tito Jun" in another. The **picture** lives on `profiles`, so it is the same everywhere.

**Why catches live on godchild_links:** a ninong is caught *per inaanak*. The poster
is "Caught" when every accepted link for that ninong in that family is `surrendered`.

## Derived values (compute in queries or views, don't store)

- Poster status for inaanak X and ninong N:
  `caught` if X's link is `surrendered`; else `spotted` if a visible sighting of N in the
  last 24h exists; else `wanted`.
- "Ninongs caught: X of Y" = X's links where `catch_status = 'surrendered'` / all accepted links.
- Ninong progress "1 of 3 caught you" = his accepted links that are surrendered / all.

## Privacy rules (enforced by RLS)

- `is_member(family)` = you have an **approved** membership. Almost every policy uses it.
- `shares_family(user)` = you and that person are both approved in at least one family.
  Used for profiles and profile pictures.
- Pending members see only their own membership row.
- Hidden sightings are visible only to that ninong and the host.
- `ninong_settings` is readable by its owner only. Of `safe_places` the owner reads only
  `id`, `label`, `radius_m`; coordinates never leave the database. Safe places are checked
  **on the server only**, inside `post_sighting`, using the spotter's location, which is
  **never stored** (decided Dec 6; a check on the spotter's phone would send his home to every
  spotter). Each check is counted (10 per spotter per hour, tested before the safe-place test),
  so nobody can probe for his home with made-up locations. The app never asks kids for their
  location; if a grown-up says no, the post goes through unchecked.
- Storage: `avatars/{user_id}/avatar.jpg` readable by people who share a family where the
  host has not hidden that person's picture (`can_see_picture`, `0007`);
  `sightings/{family_id}/{sighting_id}.jpg` readable only by people who can see that sighting
  row (so a hidden post's photo is hidden too), uploadable only by its spotter while it has
  no photo yet (`0003`).
  Always read through `createSignedUrl` (short expiry, e.g. 1 hour).

## Functions (call with `supabase.rpc(...)`)

| Function | Who | Does |
|---|---|---|
| `family_preview(code)` | anyone signed in | name, host nickname, players count for A1 |
| `my_membership(fid)` | anyone signed in | your OWN membership there (status, role, roles, is_host, nickname) + family name + host nickname; empty if you never joined. Used by the waiting screen and the `/f/[fid]` gate (`0002`) |
| `create_family(name, nickname, roles[])` | new host | creates family + approved host membership; roles go through `normalize_roles` (`NO_ROLE`, `INAANAK_ALONE`) (`0011`) |
| `join_family(code, nickname, roles[])` | anyone signed in | pending membership; same role rules as `create_family` (`0011`) |
| `review_member(fid, user, approve)` | host | approve/decline |
| `regenerate_invite_code(fid)` | host | new code (old links stop working) |
| `request_ninong(fid, ninong, inaanak?)` | inaanak, or host for a kid | creates a *requested* link |
| `answer_challenge(fid, accept, inaanaks?)` | ninong | accept/decline requests |
| `post_sighting(fid, ninong, place, note?, lat?, lng?)` | any approved member, any role (a ninong spots the *other* ninongs, or posts himself: "Pa-huli", `0014`, no safe-place check for his own post) | checks: link accepted, not off duty, ≤10/hour, then (only if lat/lng given) ≤10 location checks/hour and not in a safe place; returns id, or **NULL inside a safe place** (not raised, so the counted check is kept; the app shows the SAFE_PLACE message) (`0007`) |
| `add_safe_place(label, lat, lng, radius?)` | approved ninong who is not an inaanak anywhere (`NINONGS_ONLY`) | saves a safe place for yourself, rounded to ~100 m; max 3 (`TOO_MANY_PLACES`) (`0007`) |
| `remove_safe_place(pid)` | owner | deletes one of your safe places (`0007`) |
| `set_sighting_photo(sid, path)` | spotter | attaches the uploaded photo |
| `hide_sighting(sid)` | that ninong or host | hides the post; any *huli_sent* that points at it goes back to *looking* (never undoes a surrender) (`0004`) |
| `dismiss_reports(sid)` | host | clears reports on a post the host keeps (`0003`) |
| `send_huli(fid, ninong)` | inaanak | caller must be an approved member and the ninong approved here (`0004`); needs a visible sighting in the last 24h; records which post (`huli_sighting`) |
| `surrender(fid, inaanaks?)` | ninong | surrenders to all (or listed) pending huli |
| `update_my_nickname`, `leave_family` | member | |
| `update_my_roles(fid, roles[], nick)` | approved member, own row | changes your roles + nickname in this family, any roles (same rules as joining); a Ninong with a requested/accepted link can't drop Ninong (`NINONG_CHALLENGED`); dropping Inaanak deletes your open requests and uncaught links as a kid (surrendered ones stay). `post_sighting` now also needs the Ninong role (`0012`) |
| `save_push_subscription(endpoint, p256dh, auth)` | signed in | saves this phone's push subscription for the caller; endpoint must be a real browser push service (Google, Mozilla, Apple, Microsoft); a shared phone moves to the new player (`0005`) |
| `push_take_due(at)` | service role only | claims due outbox rows; drops rows that no longer make sense (`0005`) |
| `remove_member(fid, member)` | host | sets an approved/pending member to *removed* in this family only; never the host (`0007`) |
| `remove_member_picture(fid, member)`, `restore_member_picture(fid, member)` | host | hides/shows that person's photo **in this family only** (`memberships.picture_hidden`); their profile and other families are unchanged (`0007`) |
| `my_families()` | signed in | your OWN approved + waiting families for the switcher (E2) and E1: name, status, role, roles, is_host, nickname; only when approved: `kid_names` (ninong: accepted inaanaks), `ninong_count` (inaanak), `new_sightings` (visible posts with a photo, not yours, since `family_visits.seen_at`, else last 24h); `join_requests` only for the host. Waiting rows carry no names or counts (`0006`) |
| `mark_family_seen(fid)` | approved member | sets your `family_visits.seen_at`; quiet no-op for pending/outsiders. Called by `MemberGate` on entering and leaving a family (`0006`) |
| `set_off_duty(is_off)` | signed in | "Off duty muna" (D3): upserts your `ninong_settings` row; it is per person, so it applies in every family (`0006`) |

Errors meant for the UI are raised as codes: `OFF_DUTY`, `SAFE_PLACE`, `SLOW_DOWN`,
`NO_RECENT_SIGHTING`, `NO_ROLE`, `INAANAK_ALONE`. Map them to friendly messages, for example:
- OFF_DUTY → "Ninong is off duty muna. Try again later!"
- SAFE_PLACE → "This is one of Ninong's safe places. Let him rest!"
- SLOW_DOWN → "Whoa, that's a lot of sightings! Try again in a bit."
- NO_RECENT_SIGHTING → "Someone needs to spot him first!"

## Many families, hiding rules, recovery (Phase 6)

- **Photos of me (D3)** is a plain query: `sightings` where `ninong_id = me` and `hidden = false`.
  RLS already limits it to families where he is approved. **Remove** calls `hide_sighting`.
  A family he has left is not listed (he can't read it any more).
- **Host password** (`0008`, replaces the recovery phone; no phone numbers or SMS anywhere).
  Supabase Auth needs a login name next to a password, so the host's account gets a made-up
  one, `h-<16 random hex>@hosts.wanted-ninong.invalid` (`lib/hostLogin.ts`): never shown, never
  mailed, and `.invalid` can never receive mail. Set at the end of "Start a family game", or on
  `/me` (hosts only): `auth.updateUser({ email: <login name>, password })`, later
  `updateUser({ password })`. Same account, so every family stays. Kept only in Supabase Auth,
  never in our tables, never shown to the family. Needs **Confirm email off**
  (`auth.email.enable_confirmations = false`; **set it on the hosted project too**), otherwise
  the login name waits for a mail that never comes. Minimum password length 8 (config + hosted).
- **New phone** (`/restore`): family code → `host_sign_in_name(code)` (anon + signed in) returns
  that family's host login name if the host set a password, else null → `signInWithPassword`.
  Max 10 lookups per code per hour (`TOO_MANY_TRIES`, table `host_sign_in_tries`: code + time
  only, no policies). Wrong code and wrong password show the same message. Never creates an
  account. Everyone else (kids and other grown-ups) opens the family link again and the host
  approves them again.

- **Player password** (`0013`, Dec 7): kids and other grown-ups may pick one (after "Ask to
  join", skippable, or on `/me`). Login name `p-<16 random hex>@players.wanted-ninong.invalid`
  (`newPlayerLogin`, `lib/hostLogin.ts`); a host who already has a host login keeps it.
  `/restore` with a nickname calls `player_sign_in_names(code, nick)`: login names of approved or
  pending members of that family with that nickname (lower/trim) who set a password, either
  domain; the browser tries each with `signInWithPassword`. Max 20 lookups per code per hour
  (`player_sign_in_tries`: code + time only, no policies). Player logins are **not** host-locked
  in the switcher (`hostLogin` hint stays null) and are kept in the sign-in backup.

## Several players on one phone (decided Dec 7, `docs/spec.md` §3b)

**Device only. No table, column or RPC links accounts together** (that would tie people
across families and break rule 1). The server never learns that two players share a phone.

- **Players list** in `localStorage` (`wn:players`, `lib/players.ts`): per player `id`, a
  display hint (nickname + buddy + Santa hat, never the photo), `hostLogin`, and for non-hosts
  the saved Supabase session. **A host's tokens are never stored**: only their made-up login
  name, so switching into a host is `signInWithPassword(hostLogin, password)`.
- **Switching** (`lib/supabase/players.ts`):
  1. `refreshSession()` at the moment of switching and save the fresh tokens under the
     outgoing player. A copy saved earlier is stale (`proxy.ts` refreshes and rotates the
     cookies), and a fresh one won't be rotated by a request still in flight. (Outgoing host:
     save nothing. A host with no password can't be parked: there'd be no way back.)
  2. `refreshSession({ refresh_token })` with the incoming player's saved token. If it
     fails (token revoked), show "Mika needs to join again" and drop that player from the list.
  3. Clear the React Query cache and do a **hard navigation** (`location.assign`) so Server
     Components and `MemberGate` read the new cookies.
- **Never call `signOut()` when switching.** Its default scope is global and revokes the
  parked player's session; reusing a rotated refresh token past the reuse window also revokes
  it. For an anonymous kid that account is then gone for good. Taking a player off the phone
  only drops their entry from `wn:players`; it never signs anyone out. A parked player is
  switched in with `refreshSession({ refresh_token })` (always rotates, so a token parked
  overnight works the same as a fresh one).
- **Adding a player**: read the chosen family's `invite_code` while still signed in as the
  current player (the new account can't read `families` until approved), park the current
  one (step 1), then `signInAnonymously()` directly
  (not `ensureSignedIn`, which keeps the current session), then the normal join flow. The new
  player joins **pending**; the host approves as usual.
- **Sign-in backup** (`wn:me`, `lib/sessionBackup.ts`, Dec 7): the player who is on now, unless
  a host with a password, has `{ userId, refresh_token }` copied to
  `localStorage` on every auth event and whenever the app comes back to the front (`proxy.ts`
  rotates cookies without an event). iPhone Home Screen apps can lose page-written cookies
  after a few days; then `currentUser()` / `ensureSignedIn()` find no session and bring the same
  account back with `refreshSession({ refresh_token })`, instead of a new anonymous account.
  Never holds a host with a password (cleared when one signs in). Never cleared on sign-out;
  cleared only when the server rejects it. A restore only runs when there is no session at all,
  and drops any parked copy of that player in `wn:players`. A network error never signs anyone
  out or starts a new account: the screen says "Try again".
- **Alerts** (active player only, decided Dec 7): after a switch, if notification permission is already
  granted, re-save this phone's push subscription for the new player via
  `save_push_subscription` (it already moves a shared phone's endpoint to the caller, `0005`).

## Ninongs as spotters (Dec 6)

A ninong can also spot the other ninongs in his family (`docs/spec.md` §6). **No migration was
needed**: none of the posting steps checks the role. `post_sighting` only needs an approved
member and refuses `ninong = auth.uid()`; the `sightings/{fid}/{sid}.jpg` upload policy and
`set_sighting_photo` only check that you are that post's spotter; `reactions` only check
membership. Everything stays scoped to one family. The app keeps him out of his own lookout
list (`spottableNinongs(..., me)`).

## A ninong posts himself, "Pa-huli" (Dec 7, `0014`)

`post_sighting` no longer refuses `ninong = auth.uid()`. The usual check still applies (approved,
Ninong role, at least one accepted link here), and so do off duty (`OFF_DUTY`) and the
10-per-hour limit. For his own post the safe-place block is skipped and nothing is written to
`sighting_checks`; the app doesn't read his location. The row is an ordinary sighting with
`spotter_id = ninong_id`, so the photo upload, push, Huli ka and hiding work unchanged. C2 lists
him first as **Me** (`reportChoices` in `ReportScreen.tsx`).

## Photo upload flow

1. Client resizes + re-encodes (`lib/images.ts`): sightings max 1280px, avatars 512px square,
   JPEG quality 0.82. This strips EXIF/GPS.
2. Sighting: `post_sighting` → upload to `sightings/{fid}/{sid}.jpg` → `set_sighting_photo`.
3. Avatar: upload to `avatars/{uid}/avatar.jpg` (upsert) → update `profiles` set
   `avatar_kind = 'photo', avatar_path = ...`.

## Notifications

Migration `0005_push.sql`. Database webhooks are triggers that `pg_net`-POST
`{ type, table, record, old_record }` to the `push` Edge Function:

| Trigger | Fires when | Alert | Who gets it |
|---|---|---|---|
| `push_sighting_photo` | `sightings.photo_path` goes from null to set, post not hidden (never on insert: C2 inserts before the photo exists) | New sighting | that ninong's accepted inaanaks in that family, minus the spotter |
| `push_link_request` | `godchild_links` insert with `requested` | Inaanak request | the ninong |
| `push_link_catch` | `catch_status` looking → huli_sent | Huli ka | the ninong |
| | `catch_status` huli_sent → surrendered | Surrender | that inaanak |
| `push_member_join` | `memberships` insert as pending | Join request | the host |
| `push_member_status` | status → pending (re-join) / pending → approved | Join request / Approved | host / that member |

The function (`supabase/functions/push`; pure rules in `logic.ts`, unit-tested in
`lib/push.test.ts`) re-reads the rows, picks recipients only among **approved members of that
one family**, and writes one `push_outbox` row each. Rows go out at once, except in quiet hours
(10 PM–7 AM Asia/Manila), where `send_after` is 7:00 AM; the `pg_cron` job `push-morning`
(23:00 UTC) calls the function to send them. `push_take_due` drops a row instead of sending it if
the person left the family, the post was hidden, the Huli ka was undone or answered, or the
request was answered. Subscriptions that answer 404/410 are deleted. Payload is
`{ title (family name), body, url, tag }`: no photos, no coordinates, a typed place name only.
Text templates are in `docs/spec.md` §9. Outbox rows older than 7 days are deleted.

Config: Vault secrets `push_url` (function URL as the database sees it) and `push_secret`;
function secrets `PUSH_WEBHOOK_SECRET` (same value), `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`,
`VAPID_SUBJECT`. Without the Vault secrets the triggers do nothing (game actions never fail
because of alerts). The browser uses the public key from `lib/push-public-key.ts`.

## Tested

The migration was applied to a local Postgres 16 with Supabase-style stubs and a scenario
run: join → approve → request → accept → off duty blocked → safe place blocked →
post → outsider sees nothing → huli → surrender (Mika caught, Paolo still looking) →
hide (kid can't see, ninong can) → storage visible to members only. Run `npx supabase db reset`
to apply it on the real local Supabase stack.
