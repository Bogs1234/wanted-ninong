# Wanted: Ninong: Product spec

## 1. The idea

In Filipino Christmas tradition, ninongs (godfathers) jokingly "hide" from their inaanaks
(godchildren) to avoid giving aguinaldo (Christmas money or gifts). This app turns that into a
family game that works **anywhere in the Philippines**:

1. A relative sees a ninong somewhere (a mall, a church, a party) and snaps a photo.
2. All of that ninong's inaanaks in that family get notified.
3. Each inaanak taps **"Huli ka, Ninong!"**.
4. The ninong taps **"Surrender"**, and he is caught by that inaanak. The aguinaldo itself
   happens in real life (in person, GCash, at Noche Buena). The app does not handle money.

It is just for fun: no timer, no closed area. The season ends on **January 6** (Three Kings),
after which the family's game is archived.

## 2. Words

| Word | Meaning |
|---|---|
| Family | One game group, e.g. "Santos–Reyes Clan". Can be a big extended family. |
| Host | The grown-up who created the family. Approves who joins. Any role + host powers. |
| Inaanak (Hunter) | A child looking for their ninongs. |
| Relative (Spotter) | Any family member who helps by spotting ninongs. |
| Friend (Spotter) | A friend of the family. Plays exactly like a Relative (decided Dec 7). |
| Ninong (Wanted) | A godfather who accepted the challenge. He is also a spotter for the *other* ninongs in that family (never himself). |
| Sighting | A photo + place name + note about one ninong, posted to one family. |
| Huli ka | An inaanak's "caught you!" sent to a ninong after a sighting. |
| Surrender | The ninong accepting he's caught by a specific inaanak. |

One person = one account, and can be in **many families with a different role in each**
(e.g. Ninong in the Dela Cruz Family, Spotter in the Santos–Reyes Clan, Host of his own).

**Several roles in one family (decided Dec 7).** A grown-up can pick more than one of
Relative / Friend / Ninong in the same family (e.g. Tito Ben is a Ninong and a Relative).
An **Inaanak stays alone**: picking Inaanak clears the other roles and the other way round,
so the kid rules (no location, no safe places) stay simple. The database enforces this too.
The first role in the order Inaanak, Ninong, Relative, Friend is the **main role**: it picks
the home screen (a Ninong + Relative gets the Ninong home, which has the camera too).
Everywhere else a person can do what any of their roles can do.

**Changing roles later (Dec 7).** Family tab → own row → **Change my roles** (`/f/[fid]/roles`,
reuses A2). **Anyone can switch roles** in that family, Inaanak ↔ grown-up included, and change
their nickname, with no new approval (decided Dec 7). Same picking rules as A2 (Inaanak alone).
The one lock: **a Ninong the kids already challenged stays a Ninong** there (any request or
accepted challenge, caught or not; a "Not this year" doesn't count). He can still add or remove
Relative / Friend, go off duty or leave the family. The database refuses it too.
Adding Ninong puts nobody on a watch list; the kids still ask and he accepts. A kid who stops
being an Inaanak is asked first; their open requests and uncaught hunts there end, ninongs they
already caught stay caught. Only someone who is still a Ninong can be spotted.

## 3. Joining (screens A1–A4)

**Create a family (host).** Name the family → get an invite link, a 6-character code
(e.g. `PAROL7`, no confusable letters) and a QR code. No phone number or email: the host
starts signed in anonymously like everyone else, and as the last step picks a **host
password** (at least 8 characters), used only to get back in on a new phone (see "New
phone" below). A host who already has one (hosting a second family) skips that step.
(Decided Dec 6.)
"Send to family group chat" uses the Web Share API (Messenger, Viber, etc.).

**Join from a link (everyone else), A1 → A2 → A3:**
1. A1 *Invite*: shows family name, who invited, number of players. "No password needed."
   Opening it signs the device in **anonymously** if it isn't already.
2. A2 *Who are you?*: Inaanak / Relative / Ninong / Friend ("Pick all that fit", see
   "Several roles" above), plus a nickname ("Mika", "Tita Lorna", "Ninong Jun"). The
   nickname is per family. The host picks roles the same way when creating a family.
3. A3 *Add your picture*: choose one:
   - **Take a selfie** or **choose from gallery** (own photo), or
   - **Pick a Christmas buddy** (star, tree, gift, bell, snowman).
   - Toggle **Add a Santa hat** (on by default).
   - Note: "Only your family can see your picture."
   - Button **Ask to join** creates a *pending* membership.
4. The person sees "Waiting for [Host] to say yes" until approved.

**A4 Host approves:** list of pending people with a tag for each role they picked; **Yes!** approves, **X** declines.
Banner: "Only say yes to family!" Also shows the family code, QR and share button.

**Already have an account (E1):** if the device is already in another family, skip the
nickname/picture steps: "We know you! You're already Ninong Jun in the Santos–Reyes Clan."
Choose your roles in this family ("Join as their Ninong" / "I'm just a Tito here"); same
several-roles rule as A2.

**New phone:** "I've played before" → a **host** types the family code + host password →
all their families come back. Hosts can set or change the password in their profile (`/me`).
No phone numbers or SMS anywhere (decided Dec 6).

**Passwords for kids and grown-ups** (decided Dec 7): after **Ask to join**, a new player sees
"Pick a password" (at least 8 characters) with **Skip for now**. They can set or change it in
their profile (`/me`) any time. On a new phone: family code + their nickname in that family +
password (any case; if two players share the nickname, the one whose password fits). Switching
to them on a shared phone stays one tap (only hosts are locked). Without a password, they open
the family link again and the host approves them again.

## 3b. One phone, several players (switch player)

Many kids have no phone of their own and play on Mama's or Papa's. So one phone can hold
**several players**, and anyone can switch between them. (Decided Dec 7.)

- **Still one person = one account.** Each player on the phone is their own account, with
  their own nickname, picture, roles and catches. A kid never plays "inside" a parent's
  account, so every rule about kids (no location, inaanak alone, Huli ka only from the kid)
  keeps working as it is.
- **Who's playing?** The family switcher sheet (E2) gets a top row "Playing as Mika" with the
  other players on this phone as avatars + nicknames, and **Add someone on this phone**. Tap a
  player to switch: the app reloads on that player's home. No extra design screen; it reuses
  the E2 sheet, avatars and buttons.
- **Adding a kid.** "Add someone on this phone" → pick one of the families this phone already
  plays in (no code to type; grown-ups on this phone can already see the code) or type a code →
  A2 nickname + role → A3 picture → **Ask to join**. The host still says yes, same as any
  new player. The parent is switched to the new player while they fill it in.
- **Opening a family link on a phone that already plays there** (A1): today it goes straight
  into the family. It now shows "Playing as Tita Lorna" with **That's me** and **Someone new
  on this phone**, so a kid can join from a link on a parent's phone.
- **Host lock** (confirmed Dec 7): switching **into a host** asks for the host password every
  time. The phone never keeps the host's sign-in while another player is on, so a kid can't
  approve strangers, remove posts or hide pictures by tapping Papa's avatar. Other grown-ups
  (no password, rule 5) switch with one tap: family trust (confirmed Dec 7).
- **Alerts** (confirmed Dec 7): alerts go to **whoever is playing now** on that phone;
  switching moves them (no new permission prompt). Parked players get no alerts until they
  switch back. (Not chosen: every player on the phone gets their own alerts; needs a schema
  change.)
- **Remove from this phone**: a player can be taken off the phone (asks first). Their account
  and catches stay, but a kid who is removed can't get back in except by joining again and
  being approved again (same as "New phone" below).
- Nothing about who shares a phone is ever sent to the server or shown to the family.

## 4. Profile pictures

- Optional. Default is a Christmas buddy.
- Photo is cropped square in the browser, resized to max 512px, re-encoded as JPEG
  (removes metadata), uploaded to the private `avatars` bucket at `{user_id}/avatar.jpg`.
- Visible **only** to people who share at least one approved family with the user.
- The Santa hat is a CSS overlay when `santa_hat = true`.
- The user can change or remove their picture any time from their profile.
  The host can remove any member's picture in their family (e.g. if inappropriate).
- One picture per person across all families (nickname is per family).

## 5. Inaanak flow (B1–B4)

- **B1 My Ninongs:** header with family switcher, "Christmas in N days", "Ninongs caught:
  X of Y". Grid of Wanted cards: avatar, name, status pill (**Wanted** / **Spotted** /
  **Caught**), last sighting place + time ago.
  - *Spotted* = a visible sighting in the last 24 hours and not yet caught by this child.
- **B2 Wanted poster:** big poster with avatar + Santa hat, status, **Who has caught him?**
  chips per inaanak (caught = green check), reward line "one aguinaldo for each inaanak",
  latest sighting. Buttons: **Huli ka, Ninong!** (enabled only if there's a visible sighting
  in the last 24 hours and this child hasn't been surrendered to yet) and **Sightings**.
- **B3 Sightings feed:** newest first, filter chips by ninong. Each post: spotter avatar,
  "Tita Lorna spotted Ninong Jun", place, time, photo, note, reactions **Huli ka!** and
  **Haha** with counts. Ninong replies appear as posts with a NINONG tag. Live updates.
- **B4 Caught!:** confetti, "You caught Ninong Jun!", "Paolo and Bea are still looking",
  "Ninong surrendered! Aguinaldo is on the way", badge earned. Buttons: Tell the family →
  feed, Back to Watch List.

Inaanaks can also post sightings (same screen as spotters).

## 6. Relative / spotter flow (C1–C3)

- **C1 Lookout list:** "Hi, Tita Lorna!", count of ninongs they helped catch, big red
  **See a ninong? Snap him!** card, list of ninongs with "Mika, Paolo & Bea are looking" and
  status pill.
- **C2 Snap a sighting:** 1) who (ninong chips) 2) photo (camera or gallery; tip "Only
  Ninong in the photo, please. No strangers!") 3) **place name** text field (free text,
  max 80 chars; never a map) 4) optional note (max 200). Lock line "Only [family] can see
  this". **Send Sighting!**
  - Blocked with a friendly message if the ninong is **off duty**.
  - Rate limit: max 10 sightings per spotter per hour per family.
- **C3 Sighting sent:** wreath with check, "Mika, Paolo and Bea just got the news", preview
  card, buttons to feed / lookout.
- **Ninongs spot too** (decided Dec 6, replaces "he doesn't post sightings"): a ninong uses the
  same C2/C3 screens to snap the **other** ninongs in his family, with the same off-duty,
  safe-place and rate-limit checks. He is a grown-up, so the one-time location check applies.
  He never appears in his own lookout list. No separate role: every ninong gets this
  automatically.
- **Pa-huli: a ninong posts himself** (decided Dec 7, replaces "the server refuses a post of
  himself"): a ninong in the game here (at least one accepted inaanak) can post where he is, on
  purpose, to give his inaanaks a chance. On C2 he is the first chip, labelled **Me**; his home
  has a **Pa-huli? Post where you are** card (until every inaanak here caught him). Copy on C2
  switches to him ("Where are you?", "A clue for your inaanaks", **Tell my inaanaks!**).
  - It is a normal sighting: his inaanaks get the push, his poster turns *Spotted*, and they can
    send **Huli ka!** from it. Same rate limit.
  - **Off duty still blocks it** ("You're off duty muna. Turn it off in Hiding rules first.").
  - **No location check**: his own post skips the safe-place check, so his phone's location is
    not asked for.
  - The feed shows it as "Ninong Jun says “Hanapin n’yo ako!”" (not "Jun spotted Jun"); he
    removes it with **Remove my post** (same as hiding, so any Huli ka from it is cancelled).
- **Everyone can snap** (decided Dec 7): every role has the round red camera button in the
  middle of the bottom nav, ninongs included, so anyone can help the inaanaks find their
  ninongs. The ninong nav is Home, Sightings, [camera], Alerts, Hiding rules; his Families
  switcher is the button on his home screen.

## 7. Ninong flow (D1–D3, E3)

- **D1 Accept the challenge:** "Uh-oh, Ninong Jun! Mika, Paolo and Bea want to put you on
  their Wanted list." Four plain rules. **Accept the challenge!** / **Not this year**.
  - Inaanak links are *requested* by an inaanak (or the host on a kid's behalf) and become
    *accepted* when the ninong accepts. Only accepted links show on watch lists.
- **E3 Ninong home:** family switcher, "1 of your 3 inaanaks here caught you" progress bar,
  latest Huli ka alert, list of his inaanaks with status: *Caught you* / *Huli ka!*
  (waiting) / *Still looking*. Below that, when there are other ninongs in the game here: the
  red **See another ninong? Snap him!** card (opens C2) and **Other ninongs to look out for**
  (same rows as C1, each opens that ninong's B2 poster). His own ninong side comes first.
- **Ninong sightings:** the ninong nav has a **Sightings** tab that opens the same B3 family
  feed (all ninongs, filter chips). On a post of himself he gets **Not me! Remove this photo**
  (same as D2) instead of *Report*, and can't tap *Huli ka!* on it. On posts of other ninongs
  he reacts and reports like anyone else, and can **snap other ninongs** (see §6, "Ninongs spot
  too").
- **D2 Huli ka alert:** family tag, "Paolo and Bea found you", the sighting photo + place.
  **Surrender to Paolo and Bea** (surrenders to every inaanak with a pending huli) or
  **Not me! Remove this photo** (hides the sighting). Hiding a post, by the ninong or the
  host, cancels any Huli ka sent from it: those kids go back to *Still looking*. It never
  undoes a surrender. (Decided Dec 6.)
- **D3 Hiding rules** (apply to all his families):
  - **Off duty muna** toggle: while on, nobody can post him.
  - **Safe places**: home/office (max 3), saved with "Use my current location". At posting
    time, a grown-up spotter's phone shares its location once and the server checks whether
    it is inside one of his safe places and blocks the post. The spotter's location is never
    stored or shown; the safe place coordinates are never shown to anyone, not even him.
    Kids are never asked for location; if a spotter says no, the post goes through.
    (Decided Dec 6: checked on the server, not on the spotter's phone, so his home never
    reaches other phones; see `docs/data-model.md`.)
  - **Photos of me:** grid of sightings of him across families, each with **Remove**.

## 8. Many inaanaks, many families (E1–E2)

- A ninong has **one catch record per inaanak**. Poster is *Caught* only when every
  accepted inaanak has been surrendered to.
- **E2 Switch family:** bottom sheet listing families with role and a news badge
  ("1 new sighting", "2 want to join"), plus "Join another family with a code".
- **Host another family** (Dec 7): a host also sees **Host another family game** in E2. It opens
  the same create flow (`/new?from=<fid>`) with their name and roles prefilled from the family
  they already host; no password step (they have one). Each family stays a separate game.
- A sighting belongs to exactly one family and is only visible there.
- Hiding rules are per person, so they follow him to every family.

## 9. Notifications (web push)

| Event | Who gets it | Text |
|---|---|---|
| New sighting | That ninong's accepted inaanaks in that family (not the spotter) | "Ninong Jun spotted at SM North EDSA!" |
| Huli ka sent | The ninong | "Huli ka, Ninong! Paolo found you." |
| Surrender | That inaanak | "Ninong Jun surrendered! Aguinaldo is on the way." |
| Join request | Host | "Tita Lorna wants to join Santos–Reyes Clan." |
| Approved | The new member | "You're in! Welcome to Santos–Reyes Clan." |
| Inaanak request | The ninong | "Mika wants you on the Wanted list." |

Quiet hours 10 PM–7 AM Manila time: queue and send at 7 AM. Never include photos in the push.

## 10. Safety and privacy summary

- Private families; approval by host; invite codes can be regenerated; links stop working
  after the season ends.
- Kids: nickname + optional picture only. No chat between members, only reactions and
  short notes, so there is no private messaging with kids.
- Photos: metadata stripped, private buckets, short-lived signed URLs, only for members.
- Ninong consent, off duty, hide/remove any photo of himself, leave anytime.
- Host can remove members, posts and profile pictures. Anyone can **Report** a post to the host.
- Season cleanup: 14 days after `ends_at`, sighting photos are deleted (scheduled job).

## 11. Out of scope (for now)

Money/GCash inside the app, chat, public leaderboards across families, maps, native app
store builds.
