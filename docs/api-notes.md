# API notes

Role: API Scout. Probed 2026-12-20/21 (UTC). GET only, no auth headers, no cookies
(`credentials: "omit"` in the app). Labels as in DECISIONS.md.

## Call budget

The prompt asked for about 30 spaced probe calls. **I made about 39**, all spaced ≥ 2 s:
36 from the shell (probes + the 11 fixture recordings, counted in a tally file), 1–2 from the
localhost app to confirm CORS (TanStack Query dedupes the StrictMode double mount), and 2 tile
fetches from the browser. That is 9 over the target; the overage is the fixture recording, which
had to be one call per file. Peak rate was well under 60/min.

## Endpoints and version choice

| Use | Endpoint | Version | Why |
|---|---|---|---|
| Observation list | `/v2/observations` | v2 | Live Explore uses v2 [OBSERVED]; `fields=` trims 3 records from ~210 KB (v1) to ~3.7 KB [OBSERVED] |
| Species tab | `/v2/observations/species_counts` | v2 | Same filters; `fields=` |
| Observers tab | `/v2/observations/observers` | v2 | Same |
| Identifiers tab | `/v2/observations/identifiers` | v2 | Same |
| Taxon autocomplete | `/v1/taxa/autocomplete?q=` | v1 | Stable, returns photo + common name + rank |
| Place autocomplete | `/v1/places/autocomplete?q=` | v1 | iNaturalist Places (not Google) |
| Place detail + boundary | `/v1/places/{id}` | v1 | `geometry_geojson`, `bounding_box_geojson` |
| Taxon detail | `/v1/taxa/{id}` | v1 | Name and photo for a taxon_id in the URL |
| Density tiles | `https://api.inaturalist.org/v1/grid/{z}/{x}/{y}.png` (+ `points`, `heatmap`) | v1 | Sends `Access-Control-Allow-Origin: *` (max-age 3600) [OBSERVED]; MapLibre needs CORS for WebGL |
| Hover/click on tiles | `https://api.inaturalist.org/v1/points/{z}/{x}/{y}.grid.json` | v1 | UTFGrid; same CORS header |

Field selectors used are in `src/api/queries.ts` (`OBSERVATION_FIELDS`, `TAXON_COUNT_FIELDS`,
`USER_COUNT_FIELDS`).

**Not used:** `tiles.inaturalist.org/v2/grid` (what live uses). A browser fetch got no ACAO header,
so MapLibre can't draw it [OBSERVED].

## Tiles honor filters

The UTFGrid for the filtered query held only Insecta (`iconic_taxon_id 47158`) research-grade points
when I passed those params [OBSERVED]. So the tile layer can carry the same filters as the list.
No conflict to log.

## Parameters (as the app sends them)

`taxon_id`, `place_id`, `swlat/swlng/nelat/nelng`, `lat/lng/radius` (km), `d1/d2` (YYYY-MM-DD),
`on`, `month` (comma list), `quality_grade` (comma list), `captive`, `photos`, `sounds`,
`verifiable` (`true` default; v2 answers `any` with HTTP 422 [OBSERVED 2026-12-20], so the app omits it to drop the restriction), `iconic_taxa`, `hrank`, `lrank`, `native`,
`introduced`, `threatened`, `user_id`, `project_id`, `license`, `photo_license`, `q`,
`order_by`, `order`, `page`, `per_page`, plus `spam=false` always. Mapping and round-trip tests:
`src/lib/filters.ts`, `src/lib/filters.test.ts`.

## Pagination and limits

- Observations: `per_page` ≤ 200; **`page × per_page` ≤ 10,000**: page 51 × 200 → HTTP 403
  "Result window is too large" [OBSERVED]. The adapter flags `capped` when `total > 10000`, and
  the UI must say only the first 10,000 can be paged.
- `species_counts`: `per_page` is capped at **500** (asked 600, response said 500) [OBSERVED].
- `observers` / `identifiers`: `per_page=0` returns only `total_results` (live uses this for counts).
- Rate: iNaturalist asks for ≤ 60 req/min and throttles at 100 [DOCS: API recommended practices].
  The client enforces 60 per rolling 60 s, retries once on 429/5xx (honoring `Retry-After`, max
  10 s), debounces autocomplete in the caller (300 ms), cancels stale requests with `AbortSignal`,
  and never refetches on map pan (only the explicit "Search this area" commits a box).

## CORS from localhost

`http://localhost:5180` → `api.inaturalist.org/v2/observations`: works, no console errors, page
showed "Data source: live · 3,790 observations" for D [OBSERVED]. No proxy needed.

## Data modes and fixtures

- `VITE_DATA_MODE=live` (default) or `fixtures`. In live mode a network failure falls back to
  fixtures automatically; the app shows a visible "Showing recorded sample data" label whenever
  fixtures are in use (`dataMode.active === "fixtures"`) [SIMULATED when active].
- 17 fixture files in `src/fixtures/`, each `{ request_url, method, retrieved_at, status, response }`.
  Golden paths: D (Lepidoptera / Yosemite / Mar–Jun / wild / photos) and R (Amphibia / California /
  2020–2025 / RG / wild / photos), page 1 of every tab with small `per_page`; taxa autocomplete
  "butter", "amphib"; places "yosemite", "california"; place 14 and 68542; taxon 47157; one empty
  result (`month=1&sounds=true` on D); featured global (RG + photos). Matching is narrow: anything
  else in fixture mode returns a "not in the recorded sample" error rather than wrong data.
- Recorder: `scripts/record-fixtures.mjs` (spaced 2 s).

## Semantics notes for the UI

- `license_code: null` = all rights reserved; show "©" and the `attribution` string.
- Obscured: `obscured` or `geoprivacy`/`taxon_geoprivacy === "obscured"`; `location` is already
  the public randomized point, `public_positional_accuracy` ~28–29 km. Draw it as-is with its
  accuracy; never refine it. Private → no location.
- Species count = leaf taxa (see audit E05). Copy: "Counts leaf taxa: species, plus coarser taxa
  that have no finer identification in these results."

## Basemap

- **Pick: OpenFreeMap** (`https://tiles.openfreemap.org/styles/liberty` or `positron`).
  No API key, no registration, no usage limits, commercial use allowed [DOCS: https://openfreemap.org].
- **Required attribution** (quoted from OpenFreeMap): "OpenFreeMap © OpenMapTiles Data from OpenStreetMap".
  The "OpenFreeMap" part is optional; MapLibre shows the style's attribution automatically. The map
  footer will also credit "Observation data and tiles: iNaturalist".
- **Rejected:** Esri (current basemap styles service needs an ArcGIS account / API key; legacy tile
  URLs are deprecated) [DOCS: Esri developer docs]. Natural Earth has no hosted keyless tile service.
- Map library: **MapLibre GL 5** (`maplibre-gl` ^5.24).


## Sorting (observed 2026-12-21)
`GET /v2/observations?order_by=taxon.name` (also `taxon_name`, `taxon.rank_level`) returns 422 with allowed values `created_at, geo_score, id, observed_on, random, species_guess, updated_at, votes`. [OBSERVED] There is no server-side sort by taxon name or rank. `species_guess` is the observer's free-text guess, not the taxon name, so the app does not use it as a name sort.
