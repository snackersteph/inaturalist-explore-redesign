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

## Credits and licenses

- Data, photos and density tiles: [iNaturalist](https://www.inaturalist.org) API. Photos keep
  their own licenses and attributions, shown with each photo.
- Basemap: [OpenFreeMap](https://openfreemap.org), © [OpenMapTiles](https://openmaptiles.org),
  data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors.
- Lato font (SIL OFL 1.1), from the `lato-font` package; license in `src/assets/fonts/OFL.txt`.
- Kalam font (SIL OFL 1.1), from the `@fontsource/kalam` package (license in `node_modules/@fontsource/kalam/LICENSE`).
- Icons: lucide-react (ISC). UI primitives: Radix (MIT), styled with this project's tokens.
