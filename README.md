# iNaturalist Explore: desktop redesign prototype

A working prototype of a desktop redesign of iNaturalist Explore (usable down to a 10-inch tablet)
(https://www.inaturalist.org/observations), built from Steph Wong's Figma mocks for the
Unusual take-home. It reads the **live public iNaturalist API** (GET only, no sign-in) and
falls back to **recorded real responses** with a visible label when the API can't be reached.

Two workspaces share one URL-backed search:

- **Discover**: map-first search with a field guide (observations, species, contributors).
- **Research**: an accordion query builder, dataset metrics, result tabs, a map card,
  tables with server paging, and record and taxon inspectors.

Identify, Species Detail, accounts, upload and phones are out of scope. "Identify" is a link
to the live iNaturalist Identify page carrying the current filters, opening in a new tab.

## Run it

```bash
npm ci
npm run dev        # http://localhost:5173
npm test           # Vitest
npm run build      # type-check + production build into dist/
npm run preview    # serve dist/
```

Node 20+. Copy `.env.example` to `.env` if you want to force a data mode:

| Variable | Values | Meaning |
| --- | --- | --- |
| `VITE_DATA_MODE` | `live` (default) / `fixtures` | `fixtures` uses `src/fixtures/*.json`, real responses recorded once with their request URL and time. The UI shows a banner whenever fixtures are in use. |

No basemap key is needed: the basemap is OpenFreeMap (keyless).

## Deploying on Render

Not yet deployed or verified on Render. Settings to use:

- **Service type:** Static Site
- **Build command:** `npm ci && npm run build`
- **Publish directory:** `dist`
- **Redirects/Rewrites:** add a rewrite rule, Source `/*`, Destination `/index.html`, Action **Rewrite**
  (the app keeps its state in the query string, so this mainly guards deep links)
- **Environment:** `VITE_DATA_MODE=live` (and a Node version of 20 or newer, e.g. `NODE_VERSION=20`)

## How it maps to iNaturalist

| Concern | Approach | Evidence |
| --- | --- | --- |
| Committed vs draft filters | The URL holds the committed search, using live iNat parameter names (`taxon_id`, `place_id`, `month`, `d1`/`d2`, `captive`, `photos`, …). Sidebar edits are a draft until **Search** / **Run query**. | `src/features/explore/urlState.ts`, `useSearch.ts` |
| Place vs map viewport | A selected iNaturalist Place draws its boundary. Panning never refetches; "Search this area" stages the viewport as bounds, shown as "Current map area". | docs/audit.md (b), C14 |
| Counts and units | Every count names its unit (observations, distinct taxa, people). Species counts carry iNat's leaf-taxa note. | `api/adapters.ts` |
| Map | MapLibre + OpenFreeMap Liberty (colour; switched from Positron, Steph, 2026-12-21, with the density layer at 0.85 opacity so it reads over green parkland); iNaturalist density grid tiles (recorded encounters, not abundance); markers only for the current page of results. | C01, C05 |
| Obscured coordinates | Markers use the public (obscured) point; the inspector says "Location obscured"; nothing is reconstructed. | |
| Photos | Every photo shows its attribution and license: cards, species rows, table thumbnails, autocomplete options, and the map's hover tooltip and selected popup (marker thumbnails also carry it as a title). | `describe.ts` `creditText` |
| Rate limits | Client limiter at 60 requests/min, 300 ms autocomplete debounce, stale requests cancelled, `keepPreviousData` instead of refetching on pan. Density tiles are image loads outside the limiter. | `api/client.ts` |
| Identify / Export | Links to `/observations/identify` and `/observations/export` with the current filters, new tab, labeled as leaving the prototype. | C03, C04, C15 |

Docs: `docs/audit.md` (live behavior, conflicts C01–C18), `docs/api-notes.md` (endpoints,
call budget, CORS), `docs/tokens.md` (tokens and contrast), `DECISIONS.md` (Steph's calls).

## Deviations from the mocks

All are logged in `DECISIONS.md` under "Mock-vs-reality calls" and were confirmed by Steph.

- Basemap is OpenFreeMap, not the mocked Esri/Natural Earth look (C01).
- Real data only, no "Illustrative dataset" rows (C02, C17, C18).
- Export is a link to the live export page; the in-app export flow (R19, R20) is cut (C03).
- Map shows density tiles plus current-page markers, no clustering (C05).
- Global nav is static: no avatar, notifications or upload behavior (C07). Account filters cut (C08).
- Research uses the accordion builder everywhere; the R01 classic sidebar is not built (C09).
- Taxa tab pages through "Showing N of M" instead of "Up to 1,000 displayed" (C13).
- Rectangle and circle drawing tools are cut; "Search this area" and Place remain (C14).
- Token merges, a darker checkbox border and a focus ring (T1, T2).
- Research layout from Figma 79:9794 (Steph, 2026-12-21): orange Upload/Export data darkened from #d9711c to #b85a10 and the blue records header from #3096c5 to #1f7aa6 so white text passes AA (both 3.3:1 in the mock). The mock's blank map and grey photo squares are read as placeholders; live density and photos stay. Orange is used only on Upload and Export data.
- Site footer (Figma 78:8591) sits below the full-height app and appears when you scroll down. Its links go to the live iNaturalist pages (hrefs taken from the live footer); the "English" language control is shown as drawn but is not interactive, because language switching is out of scope.

## States not in mocks, derived

Built from the same tokens; none of these appear in the Figma frames.

- Tablet widths (Steph, 2026-12-21): the layout holds from 768 px wide (10-inch tablets, portrait 820×1180 and landscape 1180×820 checked in the browser at those sizes, not on a device). Below 1280 px: Discover's search panel can be hidden (it folds automatically after Search) and comes back from an "Edit search" button; the Research query builder overlays the results and folds after Run query; the record panel overlays from the right; the field guide narrows to 300–384 px; header, metrics, legend and footer wrap; the nav hides the prototype badge and, below 900 px, the Upload label. Desktop at 1280 px and up is unchanged.
- Resizable split view (Steph, 2026-12-21): in Research Split view, a drag handle between the map and the table resizes them (map 160 px minimum, table keeps at least 200 px). It is keyboard operable (arrow keys, Shift for larger steps, Home/End), double-click resets to the mock's 258 px, and the size is remembered for the browser session.
- Map scale of the data (Steph, 2026-12-21): below zoom 9 the map shows iNaturalist's density grid; from zoom 9 it switches to iNaturalist's points layer (one small dot per matching observation). Both are server-drawn tiles, so no extra API data requests. The legend states the total ("Observation density, all N observations"), names the points layer, and says how many records the larger dots are ("25 records on this table page"). Both layers are hidden in recorded-data mode.
- Selected record on the Research map (Steph, 2026-12-21): a yellow star with a dark outline; clicking the same row again unselects it. In Map-only view the table-page dots are hidden, since there is no table.
- Field notes styling (Steph, 2026-12-21): textured paper and a spiral binding (both CSS, no images), with the observation name in Kalam (SIL OFL, self-hosted via `@fontsource/kalam`), as is the Discover "Recently observed around the world" title.
- Field notes from a map pin (Steph, 2026-12-21): on Discover, clicking a photo pin opens that observation's field notes in the side panel (photo with credit, observed date, place with obscured/private status, observer, identifications, media, observation license, link to iNaturalist). With a search applied, "Back to field guide" returns to the list where it was; the corner button, or a click on empty map, closes it. The small popup on the pin is turned off on Discover, since the panel shows the same details.
- Reaching the footer (Steph, 2026-12-21): the map keeps mouse-wheel zoom, so a 30 px strip of page background runs along the bottom of both tabs (plus the existing right margin) where the wheel scrolls the page. A "Site links ↓" tab in that strip scrolls to the footer and moves focus there, without animation when reduced motion is set.
- Sortable observation table (Steph, 2026-12-21): date observed sorts all matching observations through the API (`order_by=observed_on`). The v2 API rejects `order_by` for taxon name or rank with a 422 (allowed values: created_at, geo_score, id, observed_on, random, species_guess, updated_at, votes; [OBSERVED] 2026-12-21), so the scientific-name options reorder only the 25 records on the current page; the menu and a visible note say so. There is no rank sort, since the table has no Rank column. All sorting lives in one "Sort by" menu in the records header, which opens on mouse hover and on click, Enter, Space or ↓ (column headers are not clickable). Thumbnails in this table are 83 px (30%, then 40%, then 50% larger than the 30 px default) and use iNaturalist's 240 px "small" image so they stay sharp. Scientific name and common name are separate columns, and the photo attribution and license sit in a Metadata column. A Research grade column shows a green check (Research Grade) or a grey x (Needs ID or Casual), each with hidden "Yes"/"No" text; quality grade is a data-quality category, not a confidence score.
- Resizable inspector (Steph, 2026-12-21): drag the left edge, or focus it and use the arrow keys (Shift for bigger steps, Home/End for min/max). The mock's 334 px is the minimum and 60% of the window (at most 900 px) is the maximum. The photo keeps the mock's ratio and loads the large size when the panel is wide. The width is remembered for the browser tab.
- Fixture banner ("recorded responses" / "live API could not be reached") with "Try live data again".
- In recorded mode the live-only density layer is hidden and the legend says so; a search that was never recorded says "This search has no recorded data" instead of showing other data.
- Applied-filters bar "Loading…" and "Couldn't load" states.
- "Showing previous results" and "Updating the map…" toasts while a new search loads.
- Field guide skeleton cards, inline load-more error, and the 10,000-result cap note.
- Research: "Running query…" button state, "Query submitted" tag, stale metric styling, "Defaults restored" notice after Reset.
- Research table, taxa and people error panels with Retry; table pager at the 10,000-result window.
- Record inspector "Private: not shown" for observations without public coordinates.
- Map "Search this area" button, layers popover with the density toggle, and locate control.
- Visible keyboard focus ring and the "Skip to search" link.

## Accessibility notes

Semantic landmarks (nav, main, aside, section), a skip link, ARIA 1.2 comboboxes, roving-tab
tablists, Radix menus, popovers and dialogs, labeled icon buttons, quality grades shown with
text and an icon, `prefers-reduced-motion` respected. Text contrast meets WCAG AA (see
docs/tokens.md). Not tested with a screen reader by a person.

## Credits and licenses

- Data, photos and density tiles: [iNaturalist](https://www.inaturalist.org) API. Photos keep
  their own licenses and attributions, shown with each photo.
- Basemap: [OpenFreeMap](https://openfreemap.org), © [OpenMapTiles](https://openmaptiles.org),
  data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors.
- Lato font (SIL OFL 1.1), from the `lato-font` package; license in `src/assets/fonts/OFL.txt`.
- Kalam font (SIL OFL 1.1), from the `@fontsource/kalam` package (license in `node_modules/@fontsource/kalam/LICENSE`).
- Icons: lucide-react (ISC). UI primitives: Radix (MIT), styled with this project's tokens.

## Design rationale

TODO (Steph)

## Time spent

TODO (Steph)
