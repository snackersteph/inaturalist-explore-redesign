# QA report: iNaturalist Explore redesign prototype

Independent QA review on 2026-12-20 (reviewer did not build the app), plus a builder re-check on 2026-12-21.
Scope and confirmed deviations taken from README.md, DECISIONS.md (C01–C18, T1–T3 are not
reported as bugs), docs/audit.md, docs/api-notes.md and docs/tokens.md.

Labels: **[OBSERVED]** = seen in the browser (localhost URL given). **[HYPOTHESIS]** = suspicion from
reading code, not reproduced. No user testing was done and no usability claims are made.

## Re-check, 2026-12-21 (after the day's UI changes)

The original review below (2026-12-20) is kept as it was. This section covers the changes Steph asked for
in the build thread on 2026-12-21 and the current status of every finding. This re-check was done by the
builder, not an independent reviewer, so read it as a regression pass.

### What I ran

| Check | Result |
| --- | --- |
| `npm run typecheck` | Pass |
| `npm test` | Pass: 5 files, 52 tests |
| `npm run build` | Pass. The large-chunk warning is unchanged (mostly MapLibre) |
| Live app | http://localhost:5180, live API, Chrome at about 1650 × 900 CSS px |
| Fixture build | `VITE_DATA_MODE=fixtures npx vite build --outDir <scratchpad>/qa-fx`, previewed on http://localhost:4191, then stopped |
| Tablet widths | The app loaded in same-origin frames at 820 × 1180 and 1180 × 820 (and 800 × 760). Not a real tablet, no touch |
| API load | About 10 page loads in this pass. No scripted or bulk requests |

### New behaviour checked [OBSERVED]

URLs use the golden-path query `place_id=68542&taxon_id=47157&month=3,4,5,6&captive=false&photos=true`.

- **Research grade column:** each row shows a green check with hidden "Yes", or a grey x with hidden "No".
  25 of 25 rows on page 1 had one or the other. The check and the x are different shapes, so status is not
  carried by colour alone. Grey `#6b7280` is 4.8:1 on white and 4.3:1 on the selected row (3:1 is needed for
  icons).
- **Sort by menu:** four options. Date observed newest/oldest (all results, through the API), and
  scientific name A–Z / Z–A (this page only, with a visible note). The rank options are gone.
- **Row selection:** a row click opens the record panel and turns the map dot into a yellow star. A second
  click on the same row closes it. Escape closes it and returns focus to the row's ID button (QA-06 still
  fixed).
- **Split view resize:** the handle is a focusable `separator` with `aria-valuenow`. ArrowDown grew the map
  from 258 to 274 px. Pointer drag resized it and the map redrew to the new size.
- **Map view:** no table-page dots and no "Selected" entry. The legend reads "Observation density, all
  3,790 observations" and "Each observation (zoom in to see)". From zoom 9, iNaturalist's points layer
  replaces the grid.
- **Discover field notes:** a photo pin opens the notes with name (Kalam), scientific name, quality badge,
  photo with credit ("Photo: (c) …"), and Observed, Place, Observer, Identifications, Media and Observation
  license. Focus moves to "Back to field guide" (or to the close button when nothing is applied). Escape and
  a click on empty map close the notes. Another pin switches them; a pan does not close them.
- **Fixture mode:** the "recorded sample data" banner shows. Density and points tiles are not requested
  (0 `v1/grid` or `v1/points` requests). The legend says "Observation density: hidden for recorded data"
  and leaves out the points line.
- **Tablet widths:** no horizontal page overflow at 800, 820 or 1180 px. Below 1280 px the Discover search
  panel folds after Search and returns from "Edit search", which takes focus. The Research builder and
  record panel overlay the results. The observation table scrolls sideways inside its card.
- **Console:** no errors on the Research and Discover golden paths.

### Status of the original findings

| ID | Status 2026-12-21 |
| --- | --- |
| QA-01 to QA-03 (P0) | Fixed on 2026-12-20, each checked in the browser then. Not re-broken in this pass |
| QA-04 to QA-09 (P1) | Fixed on 2026-12-20. QA-06 and QA-09 re-checked above |
| QA-13 | Still open. Discover says "263 species"; Research now says "Distinct taxa/species" with a tooltip. Closer, not the same |
| QA-20 | No longer applies. The metrics row became the result tabs (Figma 79:9794) and has no `<dl>` |
| QA-10 to QA-12, QA-14 to QA-19, QA-21, QA-22 | Open. Not re-checked |

### New findings

| ID | Sev | Title | Detail | Evidence |
| --- | --- | --- | --- | --- |
| QA-23 | P2 | Map tile requests are not rate-limited | The density and points tiles load from `api.inaturalist.org`. The app's 60/min limiter counts JSON calls only, so a fast zoom and pan at zoom 9+ can fetch many tile images. This is the same pattern as the live Explore map | [OBSERVED] network log on 2026-12-20; [HYPOTHESIS] on the effect at high zoom |
| QA-24 | P2 | Discover map keeps its old framing after the search panel folds on a tablet | The fit padding changes when the panel folds, but the map is not refitted, so the result can sit left of centre | [HYPOTHESIS] from code (`Discover.tsx` `fitPadding`) |
| QA-25 | P2 | Name sort is page-only | iNaturalist's v2 API has no `order_by` for taxon name (422 lists the allowed values). The UI says "this page only" and offers "Back to date order" | [OBSERVED] 422 response, recorded in api-notes.md |

### Not verified in this pass

- The Render deploy (never tried), real tablets, touch input and screen readers.
- Widths of exactly 1280 and 1920 px.
- The live-API network fallback on a real network failure.

---

## Original review, 2026-12-20

### What I ran

| Check | Result |
| --- | --- |
| `npm run typecheck` | Pass (exit 0) |
| `npm test` | Pass: 3 files, 47 tests |
| `npm run build` | Pass (exit 0). Warning: one JS chunk of 1,787 kB (494 kB gzip); four Lato weights bundled, including medium-italic |
| Dev server (already running) | http://localhost:5180, live API |
| Fixture build | `VITE_DATA_MODE=fixtures npx vite build --outDir <scratchpad>/qa-fx`, previewed on http://localhost:4191, then stopped (PID killed) |
| Browser | Chrome, own tab, closed at the end. About 14 page loads/searches against the live API, plus 2 autocomplete requests. No scripted or bulk requests |

Pages exercised: Discover golden path, Research golden path, bare `/`, `/?ws=research`, a
really empty query, a Casual-grade query, Research taxa and observation paging, inspectors,
the Data information dialog, back/forward, "Search this area", the taxon combobox, the skip link,
tab keyboard navigation, and fixture mode (golden path, a variant query, a query that was never recorded).

### What I could NOT verify

- **Widths 1280 / 1440 / 1920.** The tab's viewport was **1100 × 679 CSS px**, not the ~1233 px
  stated in the brief. That is below the app's 1280 px `min-width`, so the field guide, Research
  header actions, the "Data information" button and the fixture banner were cut off on the right.
  I did not report that as a bug. Layout at 1280/1440/1920 is unverified.
- The live-API **network-fallback** banner ("live API could not be reached") and "Try live data
  again". I did not simulate going offline. Only the configured-fixtures banner was seen.
- Screen-reader output (no AT was used), reduced-motion, full-screen map and the geolocate control.
- Contrast numbers in docs/tokens.md (not re-measured).
- The Identify, Export, Atom and taxon pages on inaturalist.org. I read link hrefs only.
  - **Incident:** one keyboard test pressed Enter on a focused species row link in the field guide.
    That opened a new tab aimed at an inaturalist.org taxon page. I closed it at once. It still
    showed "Untitled" with no URL, so it probably never loaded.
- Discover "Load more", the Sort menu and the Contributors menu were not exercised in the browser.
  They are code-read only.

### Summary

| Severity | Count |
| --- | --- |
| P0 | 3 |
| P1 | 6 |
| P2 | 13 |

### Findings

| ID | Sev | Title | Steps / URL | Expected | Actual | Evidence | Suspected file:line |
| --- | --- | --- | --- | --- | --- | --- | --- |
| QA-01 | P0 | Discover photo markers drawn at the wrong map positions | Open http://localhost:5180/?place_id=68542&taxon_id=47157&month=3,4,5,6&captive=false&photos=true and compare marker positions with their records | Each photo marker sits at its observation's public point | Markers are laid out in a horizontal row. The n-th marker is shifted right by (n−1) × 48 px from its MapLibre transform. Five records at almost the same point (`translate(559px,555px)`) rendered at x = 582, 631, 679, 727, 777. After an area search the markers ran along the top of the map, away from the density cells. With Amphibia they sat outside the park boundary. This misstates where records were made. Research dot markers are unaffected | [OBSERVED] computed style of `.maplibregl-marker` is `position: relative` and rects differ from the transforms, on the URL in Steps. Also seen on `/` and on `?place_id=68542&taxon_id=20978&…` | `src/features/explore/map/MapView.module.css:35` (`.photoMarker { position: relative }` overrides MapLibre's `position:absolute`, because the module CSS loads after `maplibre-gl.css`) |
| QA-02 | P0 | "Casual" quality grade always returns zero results | Research → Data quality → tick Casual → Run query, or open http://localhost:5180/?ws=research&place_id=68542&taxon_id=47157&quality_grade=casual | Casual observations for the query | 0 observations, 0 taxa, 0 people, then "No observations match your query… does not establish absence". The request sent `verifiable=true&quality_grade=casual`, which contradicts itself because Casual records are by definition not verifiable. Ticking Research + Casual silently drops Casual. The Identify/Export links carry the same contradiction | [OBSERVED] network request on the URL in Steps; [HYPOTHESIS] on how live Explore handles this (not checked on inaturalist.org) | `src/lib/filters.ts:174` (`verifiable` is always `true` unless `verifiable=any` is in the URL; no UI control can change it); `src/features/explore/research/QueryBuilder.tsx:115` |
| QA-03 | P0 | Fixture mode serves recorded data for queries it never recorded | Fixture build: http://localhost:4191/?ws=research&place_id=68542&taxon_id=47157&month=7,8&captive=true&quality_grade=research&rpage=2 | "Not in the recorded sample" error, as api-notes.md says ("Matching is narrow") | Shows 3,790 observations · 263 taxa · 494 · 1,225 and the March–June wild rows, including "Needs ID" rows under a Research Grade filter. Page 2 repeats page 1 (same first ID 377551887). The footer says "25 per page / 152 pages" over 6 rows. Matching uses only `taxon_id`+`place_id` (and `month=1` for empty), and ignores every other filter and `page`/`per_page`. The same code runs on the live network fallback, so a failed live request can show wrong data with a "recorded sample" banner | [OBSERVED] URL in Steps; the golden path `http://localhost:4191/?ws=research&place_id=68542&taxon_id=47157&month=3,4,5,6&captive=false&photos=true` showed 6 rows with "25 per page" | `src/fixtures/index.ts:60-70`, `:94-105` |
| QA-04 | P1 | A newly picked taxon shows as "Taxon 20978" in the draft field | Discover golden path → taxon field → select all, type "amphib", pick Amphibians | Field reads "Amphibians" | Field reads "Taxon 20978" until Search is pressed. The field only shows a name when draft = committed taxon. The same pattern is in the Research builder summary and its field | [OBSERVED] http://localhost:5180/?place_id=68542&taxon_id=47157&month=3,4,5,6&captive=false&photos=true | `src/features/explore/discover/Discover.tsx:118`; `src/features/explore/research/QueryBuilder.tsx:36` (the `setQueryData(["taxon", id])` in fields.tsx:63 is never read) |
| QA-05 | P1 | Photos shown without license or attribution | Discover golden path → Species tab. Also map marker thumbnails, hover tooltip and selected popup; Research table thumbnails; taxon autocomplete thumbnails | README: "Every photo shows its attribution and license" | Species rows (90 × 72 px photos) have no credit (panel text has none). Map marker, tooltip and popup photos have none. Table thumbnails have none. Observation cards and inspectors do show credits | [OBSERVED] `…&tab=species` on the Discover golden path; [HYPOTHESIS] for tooltip/popup (code) | `src/features/explore/discover/FieldGuide.tsx:291`; `src/features/explore/map/MapView.tsx:238-242, 412, 427`; `src/features/explore/research/tables.tsx:96, 207` |
| QA-06 | P1 | Closing the record/taxon inspector drops keyboard focus to `<body>` | Research golden path → focus "Inspect observation 377019617" → Enter → Escape | Focus returns to the row button that opened it | `document.activeElement` is BODY | [OBSERVED] http://localhost:5180/?ws=research&place_id=68542&taxon_id=47157&month=3,4,5,6&captive=false&photos=true | `src/features/explore/research/inspectors.tsx:14-33`; `Research.tsx:292-295` |
| QA-07 | P1 | Closing the Data information dialog drops focus to `<body>` | Research golden path → focus "Data information" → Enter → Escape | Focus returns to "Data information" | Focus on BODY. The dialog is opened from a plain Button, not a `Dialog.Trigger`, so Radix has nothing to return focus to | [OBSERVED] same URL | `src/features/explore/research/Research.tsx:209`; `DataInfoDialog.tsx:19` |
| QA-08 | P1 | Typing in a filled combobox appends to the selected name | Discover golden path → click the taxon field (shows "Butterflies and Moths") → type "x" | Typing starts a new search (or the text is selected first) | Query becomes "Butterflies and Mothsx" and an autocomplete request goes out with that string. The user must clear the text by hand first | [OBSERVED] same Discover URL | `src/components/Combobox.tsx:125-133` (`value={shown}` uses `selectedText` until editing starts) |
| QA-09 | P1 | Fixture mode still draws live density tiles | Fixture build, any URL, e.g. http://localhost:4191/?taxon_id=3 | Under "recorded sample data" everything is recorded, or tiles are labeled live/absent | Live `api.inaturalist.org/v1/grid` tiles render for the current (unrecorded) query, next to recorded or errored lists. They disagree with the list in QA-03's variant query | [OBSERVED] density layer visible on both 4191 URLs | `src/features/explore/map/MapView.tsx:167-182`; `src/lib/filters.ts:267` |
| QA-10 | P2 | First ArrowDown in the combobox skips the first suggestion | Type "amphib" → ArrowDown | First option active | `aria-activedescendant` = opt-1 (Amphibolid Snails). `onChange` already sets active = 0 | [OBSERVED] Discover golden path | `src/components/Combobox.tsx:132` |
| QA-11 | P2 | Taxon inspector shows "Matching records —" for taxa past page 1 | Research `&tab=species` → Next page → pick the first row (Icaricia icarioides) | Its count from the table | "—". The inspector looks only in page 1 of species_counts | [OBSERVED] http://localhost:5180/?ws=research&place_id=68542&taxon_id=47157&month=3,4,5,6&captive=false&photos=true&tab=species | `src/features/explore/research/inspectors.tsx:129-130` vs `tables.tsx:162` |
| QA-12 | P2 | Search with no criteria on Discover does nothing | http://localhost:5180/ → Search | Some feedback (Research has "Run a global query") | Nothing happens. The URL is unchanged, so `navigate` returns early | [OBSERVED] | `src/features/explore/urlState.ts:64`; `Discover.tsx:49` |
| QA-13 | P2 | Same count has two unit names across workspaces | Compare the Discover golden path with the Research golden path | One name for the leaf-taxon count | Discover "263 species" (tooltip explains leaf taxa); Research "263 Distinct taxa" and "Taxa / Species" | [OBSERVED] both golden URLs | `FieldGuide.tsx:76`; `Research.tsx:73, 81` |
| QA-14 | P2 | Unrecorded taxon title stays "Loading taxon…" after the request fails | http://localhost:4191/?taxon_id=3 (fixtures) | An error or fallback name | Field guide heading "Loading taxon…" stays next to "Latest search failed". The error copy does not say the search is outside the recorded sample | [OBSERVED] | `Discover.tsx:221`; `FieldGuide.tsx:424-425` |
| QA-15 | P2 | "Search this area" box includes map hidden under the sidebar | Discover golden path → pan → Search this area | Box = visible map area | Dashed draft box spans the full map container, including the strip under the 308 px floating sidebar | [OBSERVED] Discover golden path (dashed outline reached the left edge) | `MapView.tsx:315-326` |
| QA-16 | P2 | Map markers draw over the map legend | Research golden path → select record 377019617 | Legend stays readable | Selected marker ring is drawn on top of the legend card | [OBSERVED] | `MapView.module.css` (z-index of markers vs `.mapLegend`) |
| QA-17 | P2 | Zoom +/− buttons may not reveal "Search this area" | Discover golden path → press + without dragging | Button appears after any user zoom | [HYPOTHESIS] `moved` is set only when `moveend` has an `originalEvent`, and `zoomTo` from the custom buttons passes none. Wheel zoom and drag did reveal it [OBSERVED] | `MapView.tsx:154-157, 301` |
| QA-18 | P2 | Map markers do not match the list after changing Discover sort | Field guide → Sort → Date observed, oldest → Load more | Markers = listed cards | [HYPOTHESIS] the map uses the default-sort page 1 (`counts.observations`) plus the sorted extra pages | `Discover.tsx:55`; `FieldGuide.tsx:132-139` |
| QA-19 | P2 | "Months" mode with no month ticked shows an empty date button | Date → Months, tick none | "Any time" or a prompt | `monthsLabel([])` returns "" (blank button text) | [HYPOTHESIS] | `src/features/explore/describe.ts:45-51`; `fields.tsx:175` |
| QA-20 | P2 | Metrics `<dl>` puts `<dd>` before `<dt>` | Research metrics row | `dt` then `dd` in each group | Value `dd` precedes label `dt` (invalid order for AT) | [OBSERVED] DOM order on the Research golden path | `src/features/explore/research/Research.tsx:192-204` |
| QA-21 | P2 | Global-nav "Identify" has no visible new-tab / leaving-prototype cue | Any page, top nav | C04/C15: labeled as leaving the prototype | Screen-reader-only text only. Research's "Open in Identify" shows an external icon | [OBSERVED] | `src/features/explore/GlobalNav.tsx:41-44` |
| QA-22 | P2 | Research sort is not in the URL and does not reset paging | Observations table on page 2 → toggle Date observed sort | Page 1 of the new order, shareable URL | [HYPOTHESIS] stays on `rpage=2` of the new order; sort is lost on reload | `Research.tsx:39, 277` |

### Checks that passed

- Draft vs committed: chip removal, "Search this area" and taxon edits stayed in the draft, with
  "Map area staged" / "You have unapplied search changes". The URL and the nav Identify link kept the
  committed `taxon_id=47157` until Search [OBSERVED]. Back/forward restored both the field and the
  field-guide title [OBSERVED].
- Identify and Export hrefs on the Discover and Research golden paths match the audited live pattern
  (`verifiable=true&page=1&spam=false&place_id=68542&taxon_id=47157&month[]=3…6&captive=false&photos=true&user_id=&project_id=&swlng=…&radius=`)
  and open in `_blank` [OBSERVED]. QA-02 covers the Casual case.
- Map pan and wheel zoom made **no** JSON API requests: only `v1/grid` tile images (~36 after
  one pan + zoom) [OBSERVED, network log]. `/?ws=research` landing made no `v2` requests [OBSERVED].
- Place vs viewport: committing "Search this area" replaced `place_id` with `swlng/swlat/nelng/nelat`.
  The chip read "Custom map area", the field "Current map area" [OBSERVED].
- Obscured coordinates: the inspector prints coordinates only for open records ("Location obscured"
  / "Private: not shown" otherwise). Nothing refines the public point (code read) [HYPOTHESIS: no
  obscured record was opened in the browser].
- Quality grades show text plus icon ("Research", "Needs ID") [OBSERVED].
- Empty state (Discover, `month=1&sounds=true`) and Research empty state render with the absence caveat [OBSERVED].
- Research tabs: ArrowLeft moved selection and focus with roving tabindex [OBSERVED]. Observation
  pager wrote `rpage=2` and loaded new rows [OBSERVED]. Data information dialog: focus moved into
  the dialog on open, and Escape closed it [OBSERVED].
- Skip link is visible on focus and moves focus to `<main>` [OBSERVED].
- Fixture banner is visible in the fixture build [OBSERVED]. Unrecorded searches show the error panel with Retry [OBSERVED].
- No console errors on any page visited [OBSERVED].
