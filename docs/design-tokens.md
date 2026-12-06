# Design tokens

The look: warm cream paper, Christmas red, pine green, parol gold. Rounded, chunky and
friendly for kids. Exact values come from the screens in `design/`.

## Colours

| Token | Hex | Use |
|---|---|---|
| `red` | `#C62828` | primary buttons, WANTED, alerts |
| `red-dark` | `#8E1B1B` | headings on cream, button shadow |
| `green` | `#17603A` | headers, secondary actions, success |
| `green-dark` | `#0E3F26` | button shadow on green, lights wire |
| `night` | `#0F3B26` | Huli ka alert background |
| `gold` | `#F4B400` | parol, stars, highlight buttons (dark text on it) |
| `gold-dark` | `#9A5C00` | ninong headers, gold text (darkened from the designs' `#B26A00` in Phase 7 so white and paper text pass WCAG AA; the gold button shadow keeps `#B26A00`) |
| `cream` | `#FFF7EA` | app background |
| `paper` | `#FFF1D6` | wanted poster |
| `line` | `#F1DCC4` | card borders, dividers |
| `ink` | `#2B1B17` | main text |
| `muted` | `#6B5A52` | secondary text (passes 4.5:1 on cream) |
| `mint` | `#D6F0DF` | text on green, light green fills |

Status pills (background / text):
- Wanted `#FDE2E2` / `#8E1B1B`
- Spotted `#FFE9A8` / `#5C4300`
- Caught `#D6F0DF` / `#0E4A2B`

Avatar fallback colours: `#C62828`, `#17603A`, `#B26A00`, `#5B3B8C`, `#F4B400` (ink text).

## Type

- Headings, buttons, names: **Baloo 2**, weight 800 (700 for small titles).
- Body: **Nunito**, weight 600 body, 700–800 labels.
- Sizes: screen title 28–34, big hero 40–58, card title 17–21, body 15–16, small 12–13.
- Load from Google Fonts via `next/font/google`.

## Shape and spacing

- Screen padding 20px; gaps 10–14px between cards.
- Radius: cards 18–22, big buttons 18–20, pills 999, headers `0 0 28px 28px`.
- Primary button: height 56–60, Baloo 800 19–20px, shadow `0 5px 0 <darker shade>`.
- Secondary button: white or transparent with 3px border.
- Cards: white, `2px solid line`.
- Bottom nav: 84px, white, top border `2px line`, centre round red action button
  (64px, lifted -34px, 5px cream border).

## Components

| Component | Notes |
|---|---|
| `Lights` | 390×34 SVG string of bulbs (red, gold, white/green) at the top of every screen |
| `Avatar` | photo → buddy icon → initials; optional `SantaHat` overlay, rotated 18° top-right |
| `BuddyIcon` | star, tree, gift, bell, snowman (SVGs in `design/screens/Profile.dc.html`) |
| `StatusPill` | wanted / spotted / caught |
| `WantedCard` | red WANTED strip, avatar with hat, name, pill, last seen |
| `Button` | primary (red / green / gold), secondary (outline) |
| `Toggle` | 52–56 × 30–32 track, green when on |
| `Sheet` | bottom sheet with handle (family switcher) |
| `Confetti` | static shapes on Caught (add a light CSS animation; respect reduced motion) |
| `FamilySwitcher` | family name + chevron in headers, opens `Sheet` |

## Motion

CSS only (no animation library), defined in `app/globals.css`. Short and bouncy, never in the way.

| Class | Where | Feel |
|---|---|---|
| `animate-page` | `app/template.tsx`, `app/f/[fid]/template.tsx` | every new screen slides up 14px + fades, 320ms |
| `stagger` (on a `<ul>`) | home lists, feed, families, approvals | rows rise in one after another, 60ms apart |
| `animate-pop` | `StatusPill` (re-pops when status changes), Caught avatar | scale 0.6 → 1 with overshoot |
| `animate-stamp` | HULI KA!, CAUGHT, WANTED, Sighting sent!, Wanted: Ninong | lands like a rubber stamp |
| `animate-sheet` / `animate-fade` | `Sheet` panel / backdrop | slides up from the bottom |
| `animate-toast` | `Toast` | bubbles up |
| `animate-hop` | current `BottomNav` tab icon | hops once when the screen opens |
| `animate-beckon` | red camera button in the nav | soft pulsing ring |
| `lights-bulb` | `Lights` bulbs | twinkle out of step |
| `animate-sway` | Santa hat on Caught | gentle sway |
| `press` | nav tabs, nav camera button | squish on tap (buttons also squish via `Button`) |

Rules: easing `--ease-bounce` for playful pops, `--ease-out-soft` for movement. With
"Reduce motion" on, a global rule in `globals.css` stops all movement (things just appear).
The page wrapper uses fill `backwards` so no transform stays on it (fixed sheets and the
sticky nav keep working). The phone column has `overflow-x-clip` so stamps never cause
sideways scrolling.
