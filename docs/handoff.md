# Handoff (updated 2026-12-21)

Nothing is committed. Every file is untracked, and Steph makes every commit herself.

## 1. Done

### Phases 1–6 (by 2026-12-20)
- **Research docs:** `docs/audit.md`, `docs/api-notes.md`, `docs/tokens.md` and `docs/figma-map.md`. The Checkpoint 1 decisions are in `DECISIONS.md` (C01–C18, T1–T3).
- **Foundations:**
  - tokens in `src/styles/tokens.css`;
  - self-hosted Lato under the OFL;
  - primitives: Button, Combobox, Tabs, Menu, Popover, Tooltip, Badge, Checkbox, Segmented, Notice and Skeleton.
- **Discover:**
  - the search sidebar, with draft filters kept apart from the committed filters in the URL;
  - applied-filter chips;
  - a MapLibre map with an iNaturalist Place boundary, density tiles, photo markers and "Search this area";
  - the field guide, with Observations, Species and Contributors tabs, Load more, and empty and error states.
- **Research:**
  - the accordion query builder and dataset metrics with units;
  - Split, Map and Table views;
  - the observations table with server paging;
  - taxa, identifiers and observers tables;
  - record and taxon inspectors;
  - the Data information dialog;
  - landing, empty and partial-error states, and the global query.
- **Links out:** Identify and Export go to the live iNaturalist site with the current filters, in a new tab.
- **Data modes:** the live API by default, a clearly labelled fixtures mode, and an automatic fallback with "Try live data again".
- **QA:** the independent review fixed all 3 P0s and all 6 P1s.

### UI changes Steph asked for in the build thread (2026-12-21)
- **Layout and chrome:**
  - Research layout from Figma 79:9794: metric cards became the result tabs, with orange Export data and a blue records header (both darkened for AA);
  - "Applied filters:" chips;
  - the site footer from Figma 78:8591, reached by scrolling or the "Site links" tab;
  - a white top nav and a manila Community activity card.
- **Research table:**
  - 83 px thumbnails on every tab;
  - separate scientific and common name columns, and a Metadata column for photo credits;
  - a Research grade column with a green check or a grey x;
  - a "Sort by" hover menu with date sorted by the API and scientific name sorted within the page;
  - Rank, Media and Relative records columns removed.
- **Research interactions:**
  - the resizable record panel;
  - the resizable map and table in Split view;
  - a yellow star for the selected record, with a second click unselecting it;
  - no table-page dots in Map view.
- **Map:**
  - OpenFreeMap Liberty basemap, with density opacity at 0.85;
  - from zoom 9, iNaturalist's points layer shows every matching observation;
  - the legend states the totals.
- **Discover field notes:**
  - a pin opens the notes for that observation;
  - textured paper, a spiral binding and Kalam titles;
  - closes with the corner button, Escape or a click on empty map.
- **Tablet:** usable from 768 px wide. Below 1280 px the panels fold or overlay; desktop is unchanged.
- **Smaller copy changes:** "Date observed: Any date", the date fields wrapping in the sidebar, the Media and Additional criteria helper text removed, and the new Research title.
- **Later tweaks:** narrower Rank column, darker outlined relative-contribution bars that fill their column, pure white Explore side panel, and no "Back to results" button in the dataset info window.
- **Code cleanup (no behaviour change):**
  - removed the unreachable map marker popup and 8 unused CSS classes;
  - `densityLegendItems()` in shared.tsx builds the density and points legend lines for both maps;
  - `NARROW_QUERY` and `isNarrow()` in shared.tsx hold the tablet breakpoint; each matching CSS `@media` rule points to it;
  - `SkeletonRows` and `RetryError` in tables.tsx replace three copies each;
  - `ui.iconBtn` in ui.module.css is the shared base for the four panel collapse and close buttons. It's applied in TSX, because cross-file `composes` loaded a stale copy under the Vite dev server.

### Checks (2026-12-21)
- `npm run typecheck` passes, `npm test` passes (5 files, 52 tests) and `npm run build` succeeds.
- The browser re-check is in `docs/qa-report.md` under "Re-check, 2026-12-21".

## 2. Cut or deferred
- **Cut, per Steph's decisions:**
  - the R01 classic sidebar (C09);
  - the in-app export flow, R19 and R20 (C03);
  - drawing tools (C14);
  - account filters (C08);
  - nav avatar, notifications and upload behaviour (C07).
- **Not built:** a Map/Split/Table switch on Discover. Steph raised it on 2026-12-21, then moved on to wrap-up. My recommendation is to leave it out, so Discover stays the browsing view and Research the data view.
- **Deferred:** P2 findings QA-10 to QA-19, QA-21 and QA-22 (open, not re-checked), plus new P2s QA-23 and QA-24. QA-20 no longer applies.
- **Cleanup follow-ups, left until after submission:**
  - a shared `useDragResize` hook for the record-panel resizer and the split-view handle, which duplicate pointer, arrow-key and sessionStorage logic;
  - a `PhotoCredit` component for the "Photo: …" attribution, which is written out in about 10 places.
- **Not done:** code splitting. The build still warns about a large JS chunk, which is mostly MapLibre.

## 3. Deviations from the mocks
- **Logged in `DECISIONS.md`:** C01, C02, C03, C05, C06, C13, C17, C18, T1 and T2, as before.
- **Recorded in the README only:** the 2026-12-21 changes, as "(Steph, 2026-12-21)" lines under "Deviations from the mocks" and "States not in mocks, derived".
- **Moving them to DECISIONS.md:** the colour darkening, Liberty basemap, tablet scope, field notes and Research grade column would be stronger evidence of Steph's decisions there.
- **Open question:** `DECISIONS.md` has an agent note asking Steph to confirm the tablet scope against the "desktop web only" line.

## 4. Risks and what I couldn't verify
- **Deploy:** the Render deploy has not been tried, so I can't say it works.
- **Devices:** no real tablet, touch input or screen reader was tested. Tablet sizes were checked in browser frames only.
- **Widths:** exactly 1280 and 1920 px are unchecked.
- **Tile load:** density and points tiles come from `api.inaturalist.org`, and the 60/min limiter doesn't count them. Fast zooming and panning at zoom 9+ fetches many tiles. Live Explore uses the same pattern (QA-23).
- **Research grade semantics:** the grey x covers both Needs ID and Casual. The record panel shows the full quality grade.
- **Name sort is page-only:** the v2 API has no name `order_by`, and the UI says so.
- **Verifiable filter:** the v2 API rejects `verifiable=any` with HTTP 422 [OBSERVED], so the app leaves the parameter out. This is logged in api-notes.md.
- **Export:** it needs a sign-in on iNaturalist, so the export page itself is unchecked.
- **QA incident (2026-12-20):** one keyboard test opened a tab aimed at an iNaturalist taxon page. It was closed at once and is recorded in the QA report.

## 5. Files grouped for commits
1. **Scaffold:** `package.json`, `package-lock.json` (now includes `@fontsource/kalam`), `tsconfig.json`, `vite.config.ts`, `index.html`, `.gitignore`, `.env.example`
2. **Research docs:** `docs/audit.md`, `docs/api-notes.md`, `docs/tokens.md`, `docs/figma-map.md`, `DECISIONS.md`
3. **API layer and fixtures:** `src/api/`, `src/lib/`, `src/fixtures/`, `scripts/record-fixtures.mjs`
4. **Design tokens and primitives:** `src/styles/`, `src/assets/fonts/`, `src/components/`
5. **Explore shell and map:**
   - `src/App.tsx`, `src/main.tsx`, `src/vite-env.d.ts`;
   - in `src/features/explore/`: `GlobalNav.*`, `SiteFooter.*`, `shared.*`, `fields.*`, `describe*.ts`, `urlState.ts`, `useSearch.ts`;
   - `src/features/explore/map/`.
6. **Discover:** `src/features/explore/discover/`, including the new `ObservationNotes.tsx` and `ObservationNotes.module.css`
7. **Research:** `src/features/explore/research/`, including the new `sortPage.test.ts`
8. **QA and handoff:** `docs/qa-report.md`, `docs/handoff.md`, `README.md`

Don't commit `dist/` or `node_modules/`; `.gitignore` already excludes them. Steph fills in `TIMELOG.md`.

## 6. Render settings and a 6-step live check
**Settings:**
- **Service type:** Static Site.
- **Build command:** `npm ci && npm run build`.
- **Publish directory:** `dist`.
- **Rewrite rule:** source `/*`, destination `/index.html`, action Rewrite.
- **Environment:** `VITE_DATA_MODE=live` and `NODE_VERSION=20`.

**Live check:**
1. Open the deploy URL. You should see the world map with density, the manila "Recently observed around the world" card in Kalam, photo pins, and no fixture banner.
2. Click a pin. The field notes should open on paper with the spiral binding, a photo credit and the observation license. A click on empty map should close them.
3. Append `?place_id=68542&taxon_id=47157&month=3,4,5,6&captive=false&photos=true`. You should see Butterflies and Moths in Yosemite with totals and the boundary. Change a filter without pressing Search: "unapplied changes" should show and the URL should not change.
4. Switch to Research. Check the Research grade checks and x's, and that Sort by offers date and scientific name only. Click a row: you should see the star on the map. Click it again to unselect it, and press Escape to return focus to the row.
5. Drag the boundary between the map and the table, then zoom the map in past city level. Individual points should appear.
6. Pan the map with the Network tab open. You should see only tile requests, and no `/v2/observations` calls until you press "Search this area".
