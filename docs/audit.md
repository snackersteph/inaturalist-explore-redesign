# Audit: live iNaturalist Explore vs the redesign mocks

Role: Auditor. Observed 2026-12-20 in Chrome (signed in, read-only; no write control was clicked).
Labels: [CONFIRMED-DECISION] [OBSERVED] [DOCS] [SECONDARY] [HYPOTHESIS] [SIMULATED].

Golden-path URLs used throughout:

- **D** (Discover mocks): https://www.inaturalist.org/observations?place_id=68542&taxon_id=47157&month=3,4,5,6&captive=false&photos=true
  (Lepidoptera, Yosemite National Park, March–June, wild, has photos)
- **R** (Research mocks): https://www.inaturalist.org/observations?taxon_id=20978&place_id=14&d1=2020-01-01&d2=2025-12-31&quality_grade=research&captive=false&photos=true
  (Amphibia, California, 2020–2025, Research Grade, wild, has photos)
- Default: https://www.inaturalist.org/observations

**Viewport caveat.** The prompt asks for 1280, 1440 and 1920 px. Chrome's window would not resize
from this session (stayed at 1233 × 782 CSS px), so every live observation below is at **1233 px**.
Behavior at 1280/1440/1920 is in "Could not verify".

---

## (a) Mock inventory

Full frame list with node ids: [docs/figma-map.md](figma-map.md). Summary:

- **Discover flow** (16 frames, 43:1195 and 20:3–20:17): map-first. A floating 308 px sidebar
  holds draft criteria (What / Where / When / Organism origin / Media) with Reset + Search. Applying
  shows an "Applied filters" chip bar over the map and a 384 px "Field guide" panel on the right
  with tabs Observations / Species / Contributors ▾. Covers autocompletes, date popover, loading,
  results, marker hover/select (both directions), species list, collapsed guide, unapplied changes,
  "Search this area", empty, error.
- **Research flow** (23 frames + 4 support, 44:818–44:2074, 44:10323/12477/11209/10561):
  table-first workspace. Accordion query builder; dataset header with Open in Identify / Export
  data / •••; metric row; tabs with counts; Split / Map / Table views; record and taxon inspectors;
  taxa, identifiers, observers tables; data-information panel; CSV export modal (3 steps); empty;
  partial error; refinement; switching back to Discover keeps the query.
- **Reusable**: global nav (20:41), Research buttons (44:2172–44:2178), sidebar variants
  (63:2572 Discover, 61:2668 classic checkbox list).
- **Overlays** (44:11106–44:11707): prototype annotations plus small filter popovers.

---

## (b) Live behavior

### Does panning/zooming change the search? Is there a "redo search" control?

- **Panning does not change the search.** On D, I panned and zoomed the map; the URL, the result
  totals and the list did not change [OBSERVED, URL D].
- A **"Redo search in map"** button exists. It is disabled until the map moves [OBSERVED].
- Clicking it **replaces `place_id` with `swlat/swlng/nelat/nelng`** (plus `subview=map`), and the
  place chip reads "Custom Boundary" [OBSERVED, on R; resulting URL in Identify case 2 below].

### Places, Location and custom bounds

- Three mechanisms, all exclusive of each other in the URL:
  1. `place_id` (an iNaturalist Place with a stored boundary).
  2. `nelat/nelng/swlat/swlng` (a rectangle: from "Redo search in map" or the rectangle tool).
  3. `lat/lng/radius` (a circle, radius in km).
- When a bounding box is applied, the Identify/Download links carry `place_id=any` [OBSERVED].
- The top **Location** box uses Google Maps results; it selects an iNaturalist Place when one
  matches, otherwise it draws a rectangle "Custom Boundary". Places can be searched directly only
  under Filters → More Filters → Place. There are also "Places of Interest" and circle/rectangle
  drawing tools [DOCS: https://help.inaturalist.org/en/support/solutions/articles/151000141008-how-to-use-location-search-on-the-explore-page].
- Default (no place) live behavior: whole world [OBSERVED, default URL].
- The mocks' "Where?" autocomplete lists iNaturalist Places (Yosemite National Park, Yosemite
  Valley, Yosemite West). I will back it with `/v1/places/autocomplete`, not Google.

### Tab counts: what they mean

On D [OBSERVED]: 3,790 observations · 263 species · 494 identifiers · 1,225 observers.
On R [OBSERVED]: 199,167 observations · 77 species · 6,192 identifiers · 28,096 observers.
Global default [OBSERVED]: 369,891,631 observations · 601,309 species · 548,032 identifiers · 4,576,387 observers.

- **Observations** = matching observation records.
- **Species** = `species_counts` total, which counts **leaf taxa**: species plus coarser taxa that
  have no finer ID in the results (e.g. an observation ID'd only to genus counts as one "species"
  if nothing in that genus is ID'd lower) [DOCS: API docs for `/observations/species_counts`;
  SECONDARY: forum explanations]. This is E05.
- **Identifiers** = distinct users who added an identification to matching observations.
- **Observers** = distinct users who made matching observations.
- **Caps and paging** [OBSERVED, API]: observations: `page × per_page ≤ 10,000` (page 51 × 200 →
  HTTP 403 "Result window is too large"); `species_counts`: `per_page` capped at 500 (asked 600,
  got 500). The live species view pages through results; I did not find a visible "1,000" cap in
  the live UI (see Could not verify).
- Mock counts (56 / 29; 24,681 / 48 / 1,036 / 6,214) are illustrative; live counts differ (C02).

### Default filters

First load sends `verifiable=true`, `order_by=id`, `order=desc`, `spam=false`, `per_page=24`
to `/v2/observations`, plus `/v2/observations/species_counts`, `/v2/observations/identifiers` and
`/v2/observations/observers` (the last two with `per_page=0`, counts only) [OBSERVED, default URL,
via `performance.getEntriesByType('resource')`]. The URL itself stays bare.

### Views per tab

Live has Map, Grid and List views for Observations; Species shows a photo grid with "N observations"
per taxon and CC/© badges (`view=species`); Identifiers and Observers are tables [OBSERVED, D].
Map tiles: `tiles.inaturalist.org/v2/grid` (`style=geotilegrid`, 512 px) over a Google basemap.

### The Identify link

Live builds it from the current filters and puts it in the Filters dropdown footer (with Atom and
Download). Three real URLs, copied from the live page's link [OBSERVED]:

1. D (place): `https://www.inaturalist.org/observations/identify?verifiable=true&page=1&spam=false&place_id=68542&taxon_id=47157&month%5B%5D=3&month%5B%5D=4&month%5B%5D=5&month%5B%5D=6&captive=false&photos=true&user_id=&project_id=&swlng=&swlat=&nelng=&nelat=&lat=&lng=&radius=`
2. R after "Redo search in map" (box): `https://www.inaturalist.org/observations/identify?verifiable=true&page=1&spam=false&taxon_id=20978&place_id=any&d1=2020-01-01&d2=2025-12-31&quality_grade=research&captive=false&photos=true&user_id=&project_id=&swlng=-140.70470716338605&swlat=27.27080852899802&nelng=-86.52013685088605&nelat=46.42011239317238&lat=&lng=&radius=`
3. Circle + iconic + needs ID + sounds: `https://www.inaturalist.org/observations/identify?verifiable=true&page=1&spam=false&lat=37.75&lng=-119.59&radius=20&iconic_taxa%5B%5D=Insecta&quality_grade=needs_id&sounds=true&place_id=any&user_id=&project_id=`

Rules inferred: arrays become `key[]` repeats; an empty `place_id` becomes `any`; `user_id` and
`project_id` are always present (empty); the box keys and `lat/lng/radius` are present (empty)
unless a circle is set. `buildIdentifyUrl` reproduces all three (tests in `src/lib/filters.test.ts`).

Opening case 2 on the Identify page showed it **honors the carried filters** (8 filter chips), with
"Reviewed" unchecked and Research Grade observations listed [OBSERVED]. I clicked nothing there.

### Obscured locations and photo licenses

- Obscured records have `obscured: true` and `geoprivacy` or `taxon_geoprivacy = "obscured"`.
  `location` is the public randomized point; `public_positional_accuracy` was ~28–29 km on the
  obscured records I sampled. Private records have no public location [OBSERVED, API, R fixture].
- Live list/grid views show license badges (CC icons or ©). In the API, `license_code: null` means
  all rights reserved; `attribution` is always present on photos [OBSERVED, API].

### Export

The Filters footer "Download" link goes to `/observations/export` with the same params as Identify
[OBSERVED]. The export page needs a signed-in account [HYPOTHESIS: the export flow queues a job
for the user; I did not submit it].

---

## (c) Pain points E01–E05

| ID | Pain point | Still present? | Evidence | Severity |
|---|---|---|---|---|
| E01 | Map and grid too small | **Yes** at 1233 px: content is capped by a 1170 px `.container`; the map is 1233 × 550 with filters, stats and tabs stacked above it | [OBSERVED, D]; other widths not verified | Medium |
| E02 | Geographic modes confusing | **Yes**: Location (Google), Place (More Filters), "Redo search in map", Places of Interest, circle and rectangle tools all set geography differently; a box silently turns the place into "Custom Boundary" and `place_id=any` | [OBSERVED, R]; [DOCS] help article above | High |
| E03 | Advanced filters hard to find | **Yes**: Rank, Date, Description/Tags sit in the Filters dropdown; place, project, user, license etc. are behind a further "More Filters" | [OBSERVED, D] | Medium |
| E04 | Identify and export buried | **Yes**: Identify, Atom and Download are links in the Filters dropdown footer, next to Update Search / Reset | [OBSERVED, D] | Medium |
| E05 | Ambiguous counts | **Yes**: "Species" counts leaf taxa, unlabeled; observation paging stops at 10,000 records; `species_counts` pages at ≤ 500 | [OBSERVED, API]; [DOCS] | Medium |

---

## (d) Conflicts between the mocks and reality

Resolution options: keep mock + note · small adjustment · cut. Build cost S/M/L.

| ID | Mock frame (node) | Conflict | Evidence | Recommended resolution | Cost |
|---|---|---|---|---|---|
| C01 | 20:8, 43:1195, all map frames | Basemaps are Esri ("Basemap: Esri & contributors") and Natural Earth. Esri tiles now require an ArcGIS account/API key; there is no keyless hosted Natural Earth tile service | [DOCS] Esri basemap styles service docs; prompt requires keyless | Small adjustment: OpenFreeMap (keyless, no account) styled close to the mock; attribution text changes | S |
| C02 | 20:8, 20:12, 44:1217–44:2074 | "Illustrative dataset" tags, fictional DEMO-#### rows, users and counts | [OBSERVED] live counts differ (D 3,790/263; R 199,167/77) | Small adjustment: real API data everywhere; remove "Illustrative dataset" labels; keep layout | S |
| C03 | R18–R20 (44:1789, 44:1846, 44:1903), overlay 44:11150 | In-app CSV export modal flow; live export needs login and a server job | [OBSERVED] Download → `/observations/export` | Small adjustment: "Export data" opens the live export page with current filters in a new tab, labeled as leaving the prototype; cut R19/R20 | S |
| C04 | Overlay 44:11118 | Note says Identify "will not show the Research Grade dataset unchanged" | [OBSERVED] Identify honored all 8 filters incl. `quality_grade=research` | Small adjustment: reword to "Opens iNaturalist Identify in a new tab with these filters" | S |
| C05 | 20:8, 44:1217 | Numbered cluster bubbles + photo markers for every record; client-side clustering is not feasible for 3,790–199,167 records under the rate limit | [OBSERVED] API totals; rate rule | Small adjustment: iNaturalist grid/points tiles for density, photo markers only for the current page of results; legend says "documented encounters" | M |
| C06 | 20:5, 20:8 helper "National park boundary" | API gives `place_type 100` / `admin_level` codes, not a reliable "National park" label | [OBSERVED] `/v1/places/68542` | Small adjustment: show "iNaturalist Place boundary" (Research mock 44:989 already says this) | S |
| C07 | 20:41 global nav | Upload, notifications, avatar menu, Community/More menus are out of scope (no accounts) | [CONFIRMED-DECISION] scope | Keep mock + note: render nav statically; links go to the live site; no avatar | S |
| C08 | R02 (44:875) Community & projects | "Your Observations", "Reviewed", "Sign in for account-specific filters" need an account; some filters are URL-only on live | [CONFIRMED-DECISION] no accounts, no new URL-only controls | Cut account-specific controls; keep observer/project only if Steph wants them (they exist in live More Filters) | S |
| C09 | R01 (44:818) vs R02+ | R01 uses the classic checkbox sidebar; R02 onward uses the accordion builder | [OBSERVED] Figma | Small adjustment: build the accordion everywhere; treat R01 as the "before" | S (saves M) |
| C10 | 15 (20:16) | The mock's empty example (January, wild, photos) is **not empty** live | [OBSERVED] 5 results for D with month=1 | Keep mock + note: empty state built as drawn; demo it with a query that is empty (fixture uses month=1 + sounds=true) | S |
| C11 | R08–R23 map | Research map is a static image in the mocks (44:2180–44:2184) | [OBSERVED] Figma assets | Keep mock intent: real MapLibre map in the same card | M |
| C12 | 20:7, 20:8 "Contributors ▾" | Mock merges Identifiers and Observers under one tab with a menu; live has separate tabs | [OBSERVED] live tabs | Keep mock + note: one tab with a menu switching the two counts; each still states its unit | S |
| C13 | R12 (44:1446) | "Up to 1,000 displayed" — API pages species at ≤ 500 per request; no 1,000 cap observed live | [OBSERVED] API | Small adjustment: "Showing N of M taxa" with paging; keep "Counts are records, not abundance" | S |
| C14 | 20:15, R04 (44:989) | "Choose on map", Viewport / Rectangle / Circle: live has drawing tools, but the mock's "Current map area" + dashed draft extent is the only one drawn in detail | [OBSERVED] live tools; Figma | Keep mock + note: build "Search this area" (viewport box) + place; Rectangle/Circle drawing as cut unless Steph wants them (they map to existing URL params) | M (L with drawing) |
| C15 | Discover flow | No Identify entry point in Discover frames except the global nav "Identify" | [OBSERVED] Figma | Keep mock + note: Discover nav "Identify" carries current filters; Research has the button | S |
| C16 | 01 (43:1195) and 01b (9:39) | Duplicate frame | [OBSERVED] Figma | Keep mock + note: build once from 43:1195 | S |
| C17 | 02 (20:3) | Mock autocomplete for "Butter" shows Buttercups / Ranunculus (genus); live returns Lepidoptera, Papilionoidea, Nymphalidae, Ranunculales, Ranunculaceae | [OBSERVED] `/v1/taxa/autocomplete?q=Butter` | Keep mock + note: show whatever the API returns, same row design | S |
| C18 | 01 (43:1195) "Community activity" | Featured global photos have no defined source | [HYPOTHESIS] | Small adjustment: latest Research Grade observations with photos (fixture recorded) | S |

---

## (e) Could not verify

- Live layout at **1280, 1440 and 1920 px** (window stuck at 1233 px).
- Whether `/observations/export` works without sign-in (I didn't submit it).
- Whether live shows any cap on the species view (e.g. 1,000) when paging deep.
- How live labels obscured observations in its own list UI (seen only in the API).
- Whether `tiles.inaturalist.org/v2` tiles would ever send CORS headers (they did not to a
  browser fetch; the v1 `api.inaturalist.org` tiles do).
- Native Google Location box internals (it calls Google; not inspected).
