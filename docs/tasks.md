# Build plan

Target: **live for Simbang Gabi, Dec 16**; polish until Noche Buena (Dec 24).
Work top to bottom, one slice per Claude Code session. Each slice: database → functions
→ UI matching the screenshot → test on a real phone → tick the boxes.

## Phase 0: Setup (Dec 7)
- [x] Next.js + TypeScript + Tailwind; tokens from `docs/design-tokens.md`; Baloo 2 + Nunito
- [x] Local Supabase stack; apply `supabase/migrations/0001_init.sql`
- [x] Hosted Supabase project `ezqdbrkqvsupmhdrntug`, linked; `npx supabase db push --remote` applied 0001–0009 (Dec 6). Hosted gives tables no access by default, so `0009` grants it explicitly and local now has `auto_expose_new_tables = false` to match: **every new table needs its own grant**. Checked: same table access, functions, cron jobs and private photo buckets as local
- [x] Push alerts on hosted (Dec 6): `push` function deployed; new VAPID pair (the Phase 5 private key was never kept) + webhook secret set as function secrets and Vault `push_url` / `push_secret`, private values never printed or saved; public key in `lib/push-public-key.ts`. Checked: function refuses calls without the secret (401), database → function call answers 200
- [x] Enable **Anonymous sign-ins** (local, `supabase/config.jsonc`); Phone/SMS off (host password instead, Dec 6)
- [ ] Hosted project auth: **Anonymous sign-ins** on, **Email** provider on with **Confirm email off**, minimum password length **8**, **Phone** off (no SMS provider needed)
- [x] Generate types (`lib/database.types.ts`); browser + server Supabase clients
- [x] PWA: manifest, icons (parol), service worker shell, "Add to Home Screen" tip for iPhone
- [x] Base components: `Lights`, `Button`, `Card`, `Avatar` (+ `SantaHat`, `BuddyIcon`), `StatusPill`, `BottomNav`
- [x] `/dev` component gallery (hidden on the production site)
- [x] Deploy to Vercel: https://wanted-ninong.vercel.app (from GitHub `main`, auto-deploys on push; env `NEXT_PUBLIC_SUPABASE_URL` + `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`). Checked Dec 6: anonymous sign-in, `family_preview`, table reads all OK on hosted

## Phase 1: Joining (Dec 7–9), screens A1–A4
- [x] Create family (host): name → code + QR + Web Share "Send to family group chat" (anonymous sign-in, no phone; host password as the last step since Dec 6) — `/new`
- [x] `/join/[code]`: anonymous sign-in, `family_preview` (A1)
- [x] Role + nickname (A2)
- [x] Add your picture (A3): selfie / gallery / buddy, Santa hat toggle, `lib/images.ts` (512px square, re-encode), upload to `avatars` (camera + gallery still to try on a real phone)
- [x] "Waiting for the host" screen; realtime switch to home when approved (migration `0002`: `my_membership`, memberships in realtime)
- [x] Host approvals (A4) with `review_member`; regenerate code
- [x] **Check:** outsider link with wrong code shows a friendly error
- [ ] **Check:** a second phone can join (needs the Vercel link)

## Phase 2: Ninongs and watch lists (Dec 9–11), B1, B2, D1, E3
- [x] Inaanak: "Who are your ninongs?" picker → `request_ninong` (host can do it for small kids) — shown on the inaanak home until they pick, then `/f/[fid]/ninongs`; host: `/f/[fid]/kids` (no design: simple checklist, default not yet confirmed)
- [x] Ninong: Accept the challenge (D1) → `answer_challenge` with exactly the kids on screen; "Not this year" asks first
- [x] Inaanak home "My Ninongs" (B1) with derived status + counters + Christmas countdown (Asia/Manila)
- [x] Wanted poster (B2) with "Who has caught him?" chips (Huli ka button stays off with a hint until Phase 4)
- [x] Ninong home (E3) with per-inaanak status and progress
- [x] Role-based home at `/f/[familyId]` (relative: simple stand-in until C1) + bottom nav; tabs from later phases show "coming soon"
- [x] **Check:** tested at 390px in the browser + supabase-js script (live updates, outsider/pending/kid-for-kid blocked); real phone still to try

## Phase 3: Sightings (Dec 11–13), C1–C3, B3
- [x] Spotter lookout list (C1) — "helped catch" = ninongs surrendered from a Huli ka on one of your sightings
- [x] Snap a sighting (C2): ninong chips, camera/gallery, `lib/images.ts` (1280px), place name, note → `post_sighting` → upload → `set_sighting_photo` (if the photo fails, the post is deleted; camera still to try on a real phone)
- [x] Friendly messages for `OFF_DUTY`, `SLOW_DOWN`
- [x] Sighting sent (C3) — `/f/[fid]/report/sent?s=<id>`
- [x] Sightings feed (B3): signed URLs (30 min), filter chips, reactions, realtime inserts (via the family channel in `MemberGate`). Ninong reply posts + Reply button left out for now (decided Dec 6)
- [x] Report a post → host sees reports in A4 (preset reasons, no free text); host can **Hide post** (pulled in from Phase 7) or keep it (`dismiss_reports`, migration `0003`)
- [x] Migration `0003`: sighting photos follow the post's visibility (hidden = only that ninong + host), uploads only to your own new post, ninong who left can't be posted
- [x] **Check:** 390px in the browser + supabase-js script (`e2e3.mjs privacy`: 40 checks for outsider / pending / off duty / not accepted / left / hidden / reports / rate limit; uploaded photo is 1280px JPEG with no EXIF/GPS)

## Phase 4: Catching (Dec 13–15), B2 button, D2, B4
- [x] "Huli ka, Ninong!" → `send_huli` (disabled with hint when no recent sighting)
- [x] Ninong alert (D2): photo, who found him, **Surrender** → `surrender`; **Not me** → `hide_sighting` (also undoes a Huli ka sent from that post, `0004`)
- [x] Caught! (B4) celebration with confetti (reduced-motion safe)
- [x] **Check:** two inaanaks, one ninong: poster only turns Caught after both are surrendered to (Jun with 3 kids: stayed "1 of 3" after a partial surrender, Caught at 3 of 3; `e2e3.mjs catching`: 15 checks)

## Phase 5: Notifications (Dec 15–16)
- [x] VAPID keys; subscribe after the user taps "Turn on alerts" (never on page load) — Alerts screen for every role (bell at the top right of every home; the ninong nav has Me after Hiding rules instead, Dec 7) + on the waiting screen; iPhone outside the Home Screen gets the "Add to Home Screen" tip instead; blocked/unsupported states
- [x] `supabase/functions/push`: send to recipients per `docs/spec.md` §9; quiet hours 10 PM–7 AM Asia/Manila (outbox + 7 AM `pg_cron` flush; hidden/undone alerts dropped)
- [x] Database webhooks for sightings, godchild_links, memberships (migration `0005`, `pg_net` triggers; sighting alert fires when the photo is attached)
- [x] **Check (local):** supabase-js script `e2e5.mjs` (78 checks: recipients per event, two families never mix, pending/removed/outsider get nothing, quiet hours queue + 7 AM send + drops, VAPID-signed encrypted requests, subscription RLS + endpoint check); "Turn on alerts" tested at 390px
- [ ] **Check:** Android Chrome + iPhone (installed to Home Screen) both receive alerts (needs the hosted project + Vercel link)

**Launch to your own family on Dec 16.**

## Phase 6: Many families + hiding rules (Dec 16–20), D3, E1, E2
- [x] Family switcher sheet (E2) with news badges ("N want to join" for hosts, "N new sightings" since your last visit, migration `0006`); header switcher on every home; `/families` page (ninong "Families" tab, waiting screen link); "Join another family with a code" opens a code box
- [x] Join another family as an existing user (E1): skip nickname/picture, pick role here (role chips + name prefilled from your other family, editable; the design's "Ninong of Andrea and Lucas" card is left out: no links exist before joining)
- [x] Hiding rules (D3): Off duty muna toggle (`set_off_duty`), Photos of me (across your approved families) with Remove (asks first → `hide_sighting`). Safe places card left for Phase 7
- [x] Profile screen (`/me`, from the switcher sheet or the spotter "Me" tab): change picture / buddy / Santa hat; ~~add phone number for recovery~~ (replaced Dec 6: hosts set/change their host password here, see "Host password" below)
- [x] "I've played before" on a new phone (`/restore`, never creates an account): ~~phone OTP~~ family code + host password since Dec 6
- [x] **Check (local):** `e2e6.mjs privacy` (44 checks: switcher/badges/Photos of me only show your own families, pending and outsiders get nothing, hidden posts drop out, off duty in every family); every screen at 390px in the browser; `e2e5`, `e2e3 privacy` + `catching` still pass
- [ ] **Check:** E1/E2 on two real phones

## Host password instead of phone/SMS (Dec 6)
- [x] Migration `0008`: `host_sign_in_name(code)` (family code → host login name, max 10 lookups per code per hour) + `host_sign_in_tries`
- [x] "Start a family game" ends with "Your host password" (≥ 8 characters; skipped if the host already has one); `/me` shows "Host password" (set/change) for hosts, "New phone? open your family's link" for everyone else
- [x] `/restore`: family code + host password → all families back; wrong code and wrong password get the same friendly message
- [x] Removed: recovery phone card, "Keep your account safe" prompt, phone sign-in, SMS config + test numbers
- [x] **Check (local):** supabase-js script (13 checks: password saved at once, 7-char refused, lookup null before a password, code any case, same account + families back, wrong password refused, unknown/junk code null, 11th lookup refused, tries table unreadable, SMS sign-in off); create → password → restore with wrong + right password at 390px in the browser
- [ ] **Check:** on the hosted project, a new host password works on a second real phone (needs Confirm email off there)

## Switch player: kids on a parent's phone (proposed Dec 7, spec §3b)
- [x] Host lock by host password (yes, Dec 7)
- [x] One-tap switch for other grown-ups (yes, Dec 7)
- [x] Alerts for the active player only (Dec 7)
- [x] `lib/players.ts` (list logic, `lib/players.test.ts`) + `lib/supabase/players.ts`: players list in `localStorage` (`wn:players`), park the current player with a fresh `refreshSession()` (so nothing rotates the saved token), `setSession` the next one, never `signOut()`
- [x] E2 sheet (`components/families/PlayersOnPhone.tsx`): "Playing as …", "Switch to …" (lock icon for a host), **Add someone on this phone**, take a player off this phone (asks first)
- [x] Add a player: read the family code as the current player → park → `signInAnonymously()` → `/join/CODE` (A1 → A2 → A3 → pending); a host without a password is asked to set one first (else they could never come back)
- [x] A1 on a phone already in that family: "Playing as …" with **That's me** / **Not … ? Someone new on this phone** (`components/join/SomeoneNew.tsx`); same link on E1 (JoinAnother)
- [x] Host lock: switching into a host asks for the host password (`signInWithPassword` with the stored login name, no code lookup); host tokens never stored
- [x] Alerts follow the player: `moveAlertsHere()` re-saves the push subscription after a switch when permission is already granted
- [x] **Check (local, Dec 7):** at 375px: host creates family → Add someone → Mika joins (pending) → wrong host password refused (still Mika) → right password → host approves → one-tap switch to Mika → Mika's Watch List; `wn:players` keeps no host sign-in; A1 shows "That's me / Someone new". Alerts after a switch and token age > 1h not tried yet
- [ ] **Check:** on a real phone, add a kid, host approves, kid catches a ninong, switch back to parent

## Keep kids signed in (Dec 7)
- [x] A network hiccup never signs anyone out or makes a new account (`lib/supabase/session.ts` throws → "Try again")
- [x] Sign-in backup `wn:me` (`lib/sessionBackup.ts`, test): passwordless player on now only; if the phone lost its sign-in, the same account comes back (`refreshSession`)
- [x] **Check (local, Dec 7):** delete the `sb-*` cookies → reload `/join/…` → same anonymous user id back from `wn:me`
- [ ] **Check (local):** same after the proxy rotated the token (short `jwt_expiry`); offline cold load makes no new account; switch kid → kid → host → kid still works and `wn:me` never holds the host
- [ ] **Check:** on an iPhone Home Screen app, still the same kid after a week away

## Passwords for kids and grown-ups (Dec 7)
- [x] Migration `0013`: `player_sign_in_names(code, nick)` (max 20 lookups per code per hour) + `player_sign_in_tries`
- [x] "Pick a password" after **Ask to join** (`components/join/PasswordStep.tsx`, **Skip for now**); profile card for everyone (`PasswordCard kind="player"`)
- [x] `/restore`: family code + name in the family + password (hosts leave the name empty)
- [x] **Check (local, Dec 7):** `scripts/check-player-password.mjs` (9 checks: lookup empty before a password, login saved at once, code + nickname any case, wrong nickname empty, wrong password refused, same account back, still in the family, tries table unreadable, 21st lookup refused); at 375px: join → "Pick a password" → save → clear the phone → `/restore` with code + "jojo" + password → same account, waiting screen
- [x] `0013` applied on the hosted project (Dec 7, `supabase db push`)
- [ ] **Check:** on the hosted project, a kid's password works on a second real phone (needs the app code deployed)

## Change my roles (Dec 7, spec §2)
- [x] Decided Dec 7: anyone can switch roles (Inaanak ↔ grown-up too), but a challenged Ninong can't drop Ninong
- [x] Migration `0012`: `update_my_roles(fid, roles[], nick)` (`NINONG_CHALLENGED`; dropping Inaanak deletes that kid's open, uncaught links); `post_sighting` checks the Ninong role
- [x] `/f/[fid]/roles` (reuses A2 `RoleStep`), "Change my roles" on your own row in the Family tab; a challenged Ninong sees Ninong locked; a kid dropping Inaanak with hunts is asked first
- [x] **Check (local SQL, Dec 7, rolled back):** challenged ninong can't drop Ninong or switch to Inaanak but can swap Relative ↔ Friend; unchallenged ninong → Inaanak ok; "Not this year"-only ninong can drop Ninong; host → Inaanak ok; kid hunting → Relative removes the hunt, keeps declined; kid who caught → Friend keeps the catch; Inaanak + Friend refused; blank name refused; outsider refused
- [ ] **Check:** the screen in the browser at 390px and on a real phone (home switches after a change; Ninong lock; confirm sheet)
- [x] Ninongs have no Family tab: Me (`/me?from=<fid>`) has a "My roles" card with "Change my roles" for that family, for every role
- [x] A host playing alone gets "Change my roles" in the "It's just you so far" card (the member rows only show with 2+ players)

## Family board (Dec 7, no design screen)
- [x] `/f/[fid]/board`, a **Board** tab in every bottom nav: every approved player as a square card (Avatar + nickname, Santa hat overlay; your own card says "You" with a green border); ninong cards open their wanted poster
- [x] Ninongs in a row on top, inaanaks below, each joined to their ninongs by a curvy hanging string: red yarn while looking (also after "Huli ka!"), gold light string with bulbs once surrendered. Only **accepted** links between approved members (rule 4); requested / declined draw nothing
- [x] Relatives and friends scattered underneath (brick rows, seeded nudge + tilt from the user id, so nothing jumps); kids sit under the middle of their ninongs so strings cross less
- [x] Read-only, same RLS-scoped `useMembers` / `useLinks` queries as the Family tab; no new migration or write path. Screen readers get a hidden "Mika is looking for Ninong Jun" list
- [x] Layout math in `lib/board.ts` (`lib/board.test.ts`: only accepted links, ninong/kid/scatter bands, strings not straight, stable, no overlaps and inside the board at 335/350/390/440px)
- [x] **Check (local, Dec 7):** seeded family (3 ninongs, 4 kids, looking / huli_sent / surrendered links + one requested, 3 relatives/friends) at 375px, 390px and desktop
- [x] Board tab for every role (decided Dec 7). What it pushed out of the nav is a round button next to the bell on that home: Hiding rules (Ninong home), Badges (Watch List), Me (Lookout). The board header is gold for a ninong
- [x] **Check (local, Dec 7):** Lookout home at 390px (Me + bell buttons, Board tab opens the board, tab highlighted)
- [ ] **Check:** Watch List (Badges button) and Ninong home (Hiding rules button, gold board header) in the browser
- [ ] **Check:** on a real phone

## Pa-huli: a ninong posts himself (Dec 7, spec §6)
- [x] Migration `0014`: `post_sighting` allows `ninong = auth.uid()` for a ninong in the game here; off duty still blocks it; his own post skips the safe-place check (no location read, nothing in `sighting_checks`); same 10/hour limit
- [x] C2 lists him first as **Me** (`reportChoices`) with his own copy (**Tell my inaanaks!**); **Pa-huli? Post where you are** card on Ninong home until every inaanak here caught him
- [x] "Jun spotted Jun" wording replaced on the feed, poster, Huli ka alert, Ninong home and caught screen; **Remove my post** on his own post
- [x] **Check (local SQL, Dec 7, rolled back):** self-post accepted; a kid's `send_huli` from it → `huli_sent`; off duty → `OFF_DUTY`
- [x] `0014` applied on the hosted project (Dec 7, `supabase db push`); app deployed to Vercel from `main` (`f511394`)
- [ ] **Check:** on a real phone in prod: ninong posts himself → his inaanak gets the alert and can send Huli ka

## Phase 7: Polish (Dec 20–24)
- [x] Safe places: add home/office with "Use my current location" (owner-only), pass spotter location to `post_sighting` only at send time — card on Hiding rules (max 3); migration `0007`: coordinates rounded to ~100 m and write-only (even the owner reads only the name), checked on the server only, every location check counted (10/hour, before the safe-place test) so nobody can probe for his home; kids are never asked; if a grown-up says no to location the post goes through (decided Dec 6)
- [x] Empty states (no ninongs yet, no sightings yet) with friendly copy — most existed; added feed "No ninongs in the game yet" and Family tab "It's just you so far"
- [x] Loading skeletons, offline message, error toasts — skeletons for lists/feed/photos, offline banner, one shared toast (also for failed background loads)
- [x] Accessibility pass: contrast, focus rings, labels, 44px targets — `gold-dark` darkened to `#9A5C00` (white text was 4.2:1, now 5.4:1); focus ring ink on light, light gold in dark areas (gold on cream was 1.9:1); inputs show the ring again; feed chips/reactions ≥44px
- [x] Host tools: remove member, remove picture, hide post — Family tab (member list for everyone, Remove / Remove picture / Show picture for the host); host "Hide post" on every feed post; `remove_member_picture` now hides the photo in that family only (before it changed the profile in every family)
- [x] **Check (local):** `e2e7.mjs` (60 checks: host tools never reach another family, picture hidden in A still shows in B, removed member loses access; safe places: only grown-up ninongs can save one (never an inaanak in any family), owner sees names only, nobody reads coordinates, blocked post stores nothing, probing capped, outsiders refused); at 390px: Family tab, feed hide, Hiding rules + add safe place, a send blocked by a safe place (friendly message, nothing posted), offline banner
- [ ] **Check:** "Use my current location" and the send-time check on real phones (Android Chrome + iPhone Home Screen app), including saying no to location

## After the season
- [ ] Scheduled job: 14 days after `ends_at`, delete sighting photos; archive family
- [ ] Season recap screen ("You caught 4 ninongs!")
