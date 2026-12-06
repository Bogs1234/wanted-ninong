# UI designs

Live canvas (click through in Play mode): https://claude.ai/artifact/DpWxHBMfHH6WB9Sko9e9aX

- `screenshots/` has a PNG of every screen at 390×844 (phone size). **Match these.**
- `screens/` has each screen's markup, with exact colours, sizes, copy and inline SVG icons
  (lights, parol, Santa hat, buddies, wreath). Copy SVGs from here into React components.

### About the `.dc.html` files

They come from a design tool, so a few tags are template syntax, not real HTML:
- `{{ name }}` is a value filled in from the `renderVals()` script at the bottom
  (it shows the sample data, e.g. the list of ninongs).
- `<sc-for list=... as=...>` repeats its contents for each item.
- `<sc-if value=...>` shows its contents only when the value is true.
- `<x-dc>`, `<helmet>`, `support.js` are tool wrappers. Ignore them.

Treat everything as a **visual reference**; build real React components and data.
Initials in avatars stand in for profile pictures / buddies.

## Screen → route

| # | Screen | File | Route |
|---|---|---|---|
| A1 | Invite link | `Join.dc.html` | `/join/[code]` |
| A2 | Who are you? | `Role.dc.html` | `/join/[code]` step 2 |
| A3 | Add your picture | `Profile.dc.html` | `/join/[code]` step 3, also `/me` |
| A4 | Host approves | `Approve.dc.html` | `/f/[fid]/approve` |
| B1 | Inaanak: My Ninongs | `Main.dc.html` | `/f/[fid]` (role inaanak) |
| B2 | Wanted poster | `Wanted.dc.html` | `/f/[fid]/wanted/[ninongId]` |
| B3 | Sightings | `Feed.dc.html` | `/f/[fid]/sightings` |
| B4 | Caught! | `Caught.dc.html` | `/f/[fid]/caught/[ninongId]` |
| C1 | Relative: Lookout list | `Spotter.dc.html` | `/f/[fid]` (role relative) |
| C2 | Snap a sighting | `Report.dc.html` | `/f/[fid]/report` |
| C3 | Sighting sent | `Posted.dc.html` | `/f/[fid]/report/sent` |
| D1 | Ninong: Accept the challenge | `Accept.dc.html` | `/f/[fid]/accept` |
| D2 | Huli ka, Ninong! | `Alert.dc.html` | `/f/[fid]/huli/[sightingId]` |
| D3 | Hiding rules | `NinongSettings.dc.html` | `/settings/hiding` |
| E1 | Invited by another family | `JoinAnother.dc.html` | `/join/[code]` (existing user) |
| E2 | Switch family | `Families.dc.html` | sheet, `/families` |
| E3 | Ninong: My inaanaks | `NinongHome.dc.html` | `/f/[fid]` (role ninong) |
