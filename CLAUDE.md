# Wanted: Ninong

A just-for-fun Christmas game for Filipino families. Inaanaks (godchildren) hunt their
ninongs for aguinaldo. Relatives anywhere in the country can spot a ninong, snap a photo,
and the inaanaks see it right away. The inaanak sends "Huli ka, Ninong!", the ninong
surrenders, and the poster turns to **Caught**.

Main users are **children and their families**, so it has to be simple, safe and cheerful.

## Read these first

| File | What it holds |
|---|---|
| `docs/spec.md` | Roles, every flow, every rule. The source of truth for behaviour. |
| `docs/data-model.md` | Tables, relationships, privacy rules, functions (RPCs). |
| `supabase/migrations/0001_init.sql` | The schema itself, with Row Level Security. |
| `docs/design-tokens.md` | Colours, fonts, sizes, components. |
| `design/README.md` | Which design screen maps to which route. |
| `design/screenshots/*.png` | What each screen must look like. |
| `design/screens/*.dc.html` | The screen designs as markup (exact colours, spacing, copy). |
| `docs/tasks.md` | Build order. Work through it top to bottom. |

Before building a feature, read its section in `docs/spec.md`, then open its screenshot
and its `.dc.html` file. Match the design closely: copy, colours, spacing and icons.

## Stack

- **Next.js** (App Router, TypeScript, React Server Components where simple) as an
  installable **PWA**. Mobile-first: design width 390px, must also look fine on desktop
  (centre the phone-width column, max-width 480px).
- **Tailwind CSS**, configured with the tokens in `docs/design-tokens.md`.
- **Supabase**: Postgres + Row Level Security, Auth (anonymous sign-in + host password; no phone/SMS),
  Storage (private buckets), Realtime (sightings feed), Edge Functions (push).
- **Web Push** for notifications (VAPID keys, service worker). iPhone users must add the
  app to the Home Screen first (iOS 16.4+); show a friendly "Add to Home Screen" tip.
- Hosting: **Vercel**.

## Commands

```bash
npm run dev            # local app
npm run lint && npm run typecheck
npm run test           # vitest (pure logic)
npx supabase start     # local Supabase
npx supabase db reset  # re-apply migrations + seed
npx supabase gen types typescript --local > lib/database.types.ts
```

## Folder layout

```
app/
  join/[code]/page.tsx        A1 invite  -> A2 role -> A3 picture (one flow, client state)
  f/[familyId]/               everything inside one family
    page.tsx                  home: picks Inaanak / Relative / Ninong home by role
    wanted/[ninongId]/        B2 poster
    sightings/                B3 feed
    report/                   C2 snap a sighting
    caught/[ninongId]/        B4 celebration
    huli/[sightingId]/        D2 ninong alert
    approve/                  A4 host requests
  families/                   E2 switcher
  settings/hiding/            D3 ninong hiding rules (applies to all families)
components/ui/                Button, Card, Avatar, Lights, StatusPill, BottomNav, Sheet, Toggle
lib/supabase/                 browser + server clients
lib/images.ts                 resize + strip metadata before upload
supabase/migrations/          SQL (never edit an applied migration; add a new one)
supabase/functions/push/      Edge Function that sends web push
public/manifest.webmanifest, public/sw.js
```

## Rules that must never break

1. **Families never mix.** Every query is scoped to one `family_id`, and RLS enforces it.
   Never add a policy or RPC that leaks rows across families.
2. **No map pins, no live location.** A sighting stores a typed **place name** only.
   Never store or show coordinates of a ninong.
3. **Strip photo metadata.** Every photo (sightings and profile pictures) is re-encoded in
   the browser (`lib/images.ts`, canvas → JPEG, max 1280px) before upload, which removes
   EXIF/GPS. Never upload the original file.
4. **A ninong is only on a watch list after he accepts.** He can go off duty, hide any
   sighting of himself, and leave any family.
5. **Kids give no personal data.** Kids only enter a nickname and choose a photo or a
   Christmas buddy. No email, phone or birthday for anyone. A password (for a new phone) is
   the only extra: a host must pick one; kids and other grown-ups are offered one after
   joining and may skip it (Dec 7). It lives only in Supabase Auth behind a made-up login name.
6. **Only approved members see anything.** A pending member sees only the "waiting for
   the host" screen.
7. All writes that change game state go through the SQL functions in the migration
   (`join_family`, `send_huli`, `surrender`, ...), not direct table updates.

## Next.js 16 notes

- `cacheComponents` is on. Client flows read params with `useParams()` inside a `<Suspense>` in the page.
- `app/f/[fid]/layout.tsx` gates everything with `MemberGate` (pending → waiting screen). Every page under
  `/f/[fid]` must `export const instant = false;` and read its family via `useMembership()`.
- Run npm/npx inside WSL (Node 24 via nvm), not Windows PowerShell.

## UI rules

- Copy is plain, warm and kid-friendly; Taglish is welcome ("Huli ka!", "Off duty muna").
  No technical words on screen.
- Touch targets ≥ 44px. Primary buttons 56–60px tall with the darker "3D" bottom shadow.
- Icons: inline stroke SVG (lucide-react is fine). **No emoji in the UI.**
- Every screen has the Christmas lights strip at the top (`<Lights/>`).
- Avatars: show the profile photo if set, else the chosen Christmas buddy, else initials.
  The Santa hat is a CSS overlay (`santa_hat` flag), never baked into the image.
- Real `<button>`, `<a>`, `<label>` + `<input>`; `aria-label` on icon-only buttons.

## How to work

- Build **one vertical slice at a time** from `docs/tasks.md` (database → RPC → UI → test
  on a real phone). Tick the box when done.
- Keep components small; no global state library. Server data via Supabase client +
  React Query is fine.
- If the spec is unclear, ask instead of guessing on anything about privacy or kids.
