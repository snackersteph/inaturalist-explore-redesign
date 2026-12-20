# Design tokens

Source: raw values from Figma `get_design_context` (file `15TrMizqdCH78R2N8WID1d`) on these
representative frames. No value here was read off a screenshot.

| Node | What it is |
|---|---|
| 20:41 | Global navigation |
| 69:3013, 69:3451 | Explore sidebar (Discover), applied and "unapplied changes" states |
| 20:4198, 20:4745 | Field guide panel, results and error state |
| 20:3452 | Map workspace: overlays, legend, chips, map controls, photo markers, clusters |
| 20:595 | Date observed popover |
| 44:1273 | Research results workspace (header, metrics, tabs, map card, table) |
| 44:10207 | CSV export panel (Research buttons, modal) |

The file defines no Figma variables for these frames; every value is a raw hex or px.
The semantic names below are my proposal [HYPOTHESIS].

## Colors

### Merges (near-duplicates folded together)

Each merge is under ΔE ~1 and reads as the same color. Discover frames use one value and
Research frames use the other, so they look like drift, not intent. **Steph's call on each.**

| Kept | Merged in | Where the merged value appears |
|---|---|---|
| `#4c6055` | `#506157` | Secondary text; `#506157` only in Research frames (64 uses in 44:1273) |
| `#dce3d9` | `#dbe3d9` | Hairlines and input borders; `#dbe3d9` only in Research frames |
| `#f2f3ee` | `#f3f4ef` | Segmented-control track and quiet button; `#f3f4ef` only in Research |
| `#eaf3e8` | `#eaf2e9` | Research Grade badge and summary tint |
| `#76521e` | `#72551e` | Amber text: draft map label vs "unapplied changes" notice |
| `#dbe8e5` | `#dce8e4` | Map placeholder background |
| `#dce3d9` | `#e0e5da` | Sidebar card outline (`#e0e5da`) vs hairline: kept separate if Steph prefers, ratio 1.0 |

Not merged, because the difference reads as intentional:
`#eef4ec` (selected chip/month) vs `#eaf3e8` (badge) vs `#e4eee2` (cluster fill);
`#cbd5c8` (field guide left rule) vs `#dddcd0` (warm divider inside the field guide).

### Proposed semantic tokens

| Token | Value | Used for |
|---|---|---|
| `--color-text` | `#22362c` | Titles, labels, body |
| `--color-text-muted` | `#4c6055` | Secondary text, inactive tabs, placeholders |
| `--color-text-accent` | `#204d39` | Active tab, selected chip text, map overlay buttons |
| `--color-accent` | `#286047` | Primary button fill, links, active underline, eyebrow, checked checkbox |
| `--color-on-accent` | `#ffffff` | Text on accent (one frame uses `#fffefa`; same contrast) |
| `--color-surface` | `#fffefa` | Cards, sidebar, popovers, overlays, modal |
| `--color-surface-field` | `#ffffff` | Inputs, selected segment |
| `--color-surface-panel` | `#faf7ef` | Field guide panel |
| `--color-surface-quiet` | `#f2f3ee` | Segmented track, global search, quiet button |
| `--color-surface-subtle` | `#f7f8f3` | Research table zebra/header (1 use) |
| `--color-tint-accent` | `#eaf3e8` | Research Grade badge, dataset summary |
| `--color-tint-selected` | `#eef4ec` | Applied chips, selected months |
| `--color-border` | `#dce3d9` | Inputs, hairlines, outlines |
| `--color-border-panel` | `#cbd5c8` | Field guide left rule |
| `--color-border-warm` | `#dddcd0` | Field guide dividers, collapse button |
| `--color-border-control` | `#9aaba0` | Unchecked checkbox |
| `--color-border-selected` | `#9db9a5` | Selected month cell |
| `--color-badge-dark` | `#253a30` | Photo-count badge on cards |
| `--color-danger-text` | `#804f34` | "Latest search failed" |
| `--color-danger-tint` | `#f6eadd` | Error icon tile |
| `--color-warning-text` | `#76521e` | Draft label, unapplied notice |
| `--color-warning-tint` | `#f7efd9` | Unapplied changes notice |
| `--color-draft-label` | `#fff5df` | "Draft map area" label |
| `--color-draft-key` | `#fff1d4` | Legend key for draft area |
| `--color-draft-stroke` | `#976b2b` | Dashed draft extent |
| `--color-draft-fill` | `#e7c9831a` | Draft extent fill (10% alpha) |
| `--color-boundary-stroke` | `#527c60` | Applied place boundary |
| `--color-boundary-fill` | `#dceadc` | Applied place boundary key |
| `--color-cluster-fill` | `#e4eee2` | Count cluster bubble |
| `--color-cluster-stroke` | `#6d9676` | Count cluster ring (1.25 px) |
| `--color-map-placeholder` | `#dbe8e5` | Map background before tiles load |

## Typography

Font: **Lato** in four styles: Regular (400), Medium (500), SemiBold (600), Medium Italic.
All line heights in Discover frames are `normal`; Research frames set explicit ones.

| Token | Size / weight / extra | Example |
|---|---|---|
| `display` | 34 SemiBold | Sidebar "Explore" |
| `title-xl` | 30 SemiBold | Field guide title |
| `title-lg` | 26–27 SemiBold | Error heading; Research dataset title (27, lh 36) |
| `title-md` | 23 SemiBold, lh 31 | Modal title |
| `title-sm` | 19–21 SemiBold | Popover title (19), card title (21), metric values (20) |
| `heading` | 14 SemiBold, lh 19 | Section heading, place line (14 Medium) |
| `label` | 13 SemiBold | Field labels, nav links (13 Medium), buttons |
| `body` | 12 Regular/Medium | Inputs, tabs, body text (lh 16–18) |
| `small` | 11 Regular/Medium/SemiBold | Helper text, overlays, legend title (lh 15) |
| `caption` | 10 Medium/SemiBold | Chips, meta, legend items, segmented options (lh 13–14) |
| `micro` | 9 Medium/SemiBold | Badges, map attribution, date mode tabs |
| `eyebrow` | 10 SemiBold, tracking 1.25–1.4, uppercase | "FIELD GUIDE", "EXPORT DATA", "APPLIED FILTERS" (0.9) |
| `scientific` | 12 Medium Italic | Scientific names |

Merges: eyebrow tracking 1.25 / 1.4 / 0.9 px → 1.4 px for panel eyebrows, 0.9 px for the map
overlay. 19/20/21 px kept as distinct sizes (different roles).

**Legibility flag (not a contrast failure):** 9 px text is used for badges, the map attribution
and the date-mode tabs; 10 px for a lot of meta. All pass contrast, but these sizes are small for
desktop body use. I will build them as drawn unless Steph wants a 10/11 px floor.

## Spacing

Values seen: 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 13, 14, 15, 17, 18, 21, 22, 24.
Proposed scale (px): `2 3 4 5 6 8 10 12 14 18 22 24`. Merges: 7→6 or 8 by context, 9→8,
13→12, 15→14, 17→18, 21→22. **I would keep exact Figma values in components** and use the scale
only for new, derived states; say if you want strict snapping.

Layout constants: global nav height 64, page gutter 24, sidebar width 308 (inner 270),
sidebar padding 18, field guide padding 18, tab height 40, input height 39, button heights
34/38/40, segmented control 30 (track padding 3), map control 36×36.

## Radii

| Token | px | Used for |
|---|---|---|
| `radius-xs` | 2–3 | Checkbox (3), legend keys (2) |
| `radius-sm` | 4–5 | Badges, segmented option, Research chips |
| `radius-md` | 6–8 | Chips (6), buttons (7–8), inputs (8), month cells (6) |
| `radius-lg` | 9–10 | Overlays, legend, cards, map controls |
| `radius-xl` | 12–13 | Popover (12), modal (13), error icon tile (13) |
| `radius-2xl` | 15 | Sidebar card, photo marker |
| `radius-pill` | 19 | Cluster bubble |

Merge: buttons use 7 in Research and 8 in Discover → **8**, Steph's call.

## Borders

1 px solid everywhere, except: cluster ring 1.25 px; draft extent 2 px dashed; legend draft key
1 px dashed; nav active indicator 3 px bar (radius 1); tab underline 2 px.

## Shadows

| Token | Value | Used for |
|---|---|---|
| `shadow-sm` | `0 3px 6px #1730241f` | Map overlays, legend, clusters |
| `shadow-sm-strong` | `0 3px 6px #17302424` | "Search this area", field guide toggle |
| `shadow-md` | `0 3px 12px #17302424` | Map navigation |
| `shadow-marker` | `0 3px 12px #17302440` | Photo markers |
| `shadow-lg` | `0 5px 10px #1a332624` | Sidebar card, popovers |
| `shadow-xl` | `0 16px 36px #14291c38` | Modal / side panel |

Merge proposal: `shadow-sm` and `shadow-sm-strong` differ only by alpha (12% vs 14%) → one token.

## Motion

None in the design context for these frames. I will use 120 ms ease-out for hover/press and
180 ms for popovers, and honor `prefers-reduced-motion` [HYPOTHESIS, not in mocks, derived].

## Contrast (WCAG 2.2 AA)

Computed with the WCAG relative-luminance formula.

**Text: every pair passes AA (≥ 4.5:1).** Lowest is muted text on the map placeholder, 5.36.

| Text | Background | Ratio |
|---|---|---|
| `#22362c` | `#faf7ef` / `#fffefa` / `#fff` | 12.02 / 12.75 / 12.87 |
| `#4c6055` | `#faf7ef` / `#fffefa` / `#f2f3ee` / `#dbe8e5` | 6.30 / 6.69 / 6.05 / 5.36 |
| `#506157` | `#eaf2e9` / `#f3f4ef` | 5.76 / 5.96 |
| `#204d39` | `#faf7ef` / `#eaf3e8` / `#eef4ec` / `#e4eee2` | 8.99 / 8.47 / 8.61 / 8.08 |
| `#286047` | `#fffefa` / `#faf7ef` / `#eaf2e9` | 7.29 / 6.87 / 6.44 |
| `#fff` | `#286047` / `#253a30` | 7.36 / 12.16 |
| `#804f34` | `#faf7ef` | 6.36 |
| `#76521e` | `#fff5df` | 6.47 |
| `#72551e` | `#f7efd9` | 6.03 |

**Non-text (WCAG 1.4.11, needs ≥ 3:1 where the border is the only thing that shows the control):**

| Element | Pair | Ratio | Result |
|---|---|---|---|
| Input / button outline | `#dce3d9` on `#fff` | 1.31 | **Fails** |
| Unchecked checkbox | `#9aaba0` on `#fff` | 2.41 | **Fails** |
| Unselected month cell | `#dce3d9` on `#fff` | 1.31 | **Fails** (text label carries it) |
| Selected month cell | `#9db9a5` on `#eef4ec` | 1.89 | Fails as a border; selection also shown by text color + fill |
| Cluster ring | `#6d9676` on `#e4eee2` | 2.81 | Fails (the number inside carries it) |
| Draft extent | `#976b2b` on map | 3.75 | Passes |
| Place boundary | `#527c60` on its fill | 3.82 | Passes |

Inputs sit on white inside a `#fffefa` card, so the field edge is nearly invisible to low-vision
users. Proposed fix needing Steph's call: darken `--color-border-control` (checkbox) to a value
≥ 3:1 (e.g. `#7f9185`, ≈3.3:1) and keep hairlines as drawn but give inputs a visible focus ring
(`#286047`, 2 px) so the active field is always clear. Focus rings are not in the mocks and will be
listed as derived.

## Fonts and licenses

- **Lato**: SIL Open Font License 1.1 [DOCS: https://fonts.google.com/specimen/Lato/license].
  Free to self-host and ship in a public demo.
- **Issue found:** the mocks use Lato Medium (500), SemiBold (600) and Medium Italic. Google Fonts
  (and `@fontsource/lato`) ship only 100/300/400/700/900, so those three weights are missing there.
  They exist in Lato 2.0 (latofonts.com, also OFL).
- **Plan:** the npm package `lato-font` 3.0.0 (license "MIT AND OFL-1.1": MIT for the packaging,
  OFL for the fonts) contains `lato-normal`, `lato-medium`, `lato-medium-italic` and `lato-semibold`
  as woff2 [OBSERVED: `npm pack lato-font`, file list]. I will self-host those four files and keep
  the OFL text in the repo. No license blocker.
- No other fonts in the frames. Icons are inline SVG from the mocks (vector groups, no icon font).
