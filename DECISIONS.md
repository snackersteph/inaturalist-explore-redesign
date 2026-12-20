# Decisions

Where this file and a mock disagree, this file wins (from Checkpoint 1 onward).

## Scope

- [CONFIRMED-DECISION] Desktop web Explore only. Identify, Species Detail, mobile, accounts, upload, profiles and projects are OUT. Any attached research brief that lists Identify as a core page is superseded on that point.
- [CONFIRMED-DECISION] Identify = a link to https://www.inaturalist.org/observations/identify that carries the current filters over, matching the live product. It opens in a new tab and is labeled as leaving the prototype.
- [CONFIRMED-DECISION] No new features. A URL-only iNaturalist parameter is never exposed as a new visible control.
- [CONFIRMED-DECISION] Data comes from the live public iNaturalist API (read-only), with recorded real fixtures as a visibly labeled fallback.
- [CONFIRMED-DECISION] Deploy target is Render (static site), not Vercel. Vercel references in attached material are ignored.
- [CONFIRMED-DECISION] Basemap: one that needs no API key and whose terms allow a public demo deploy.

## Mock-vs-reality calls

- C01 [CONFIRMED-DECISION] Steph, 2026-12-20 (PST): "all as recommended" → OpenFreeMap basemap instead of Esri / Natural Earth; attribution updated.
- C02 [CONFIRMED-DECISION] Steph, 2026-12-20 (PST): "all as recommended" → Real API data everywhere; remove "Illustrative dataset" labels and DEMO rows.
- C03 [CONFIRMED-DECISION] Steph, 2026-12-20 (PST): "all as recommended" → Export data = link to live /observations/export with current filters, new tab, labeled as leaving; R19/R20 cut.
- C04 [CONFIRMED-DECISION] Steph, 2026-12-20 (PST): "all as recommended" → Reword Identify note: opens iNaturalist Identify in a new tab with these filters.
- C05 [CONFIRMED-DECISION] Steph, 2026-12-20 (PST): "all as recommended" → iNaturalist density tiles + photo markers for the current page only; no client clustering.
- C06 [CONFIRMED-DECISION] Steph, 2026-12-20 (PST): "all as recommended" → Helper text "iNaturalist Place boundary" instead of "National park boundary".
- C07 [CONFIRMED-DECISION] Steph, 2026-12-20 (PST): "all as recommended" → Static global nav; links go to the live site; no avatar/notifications/upload behavior.
- C08 [CONFIRMED-DECISION] Steph, 2026-12-20 (PST): "all as recommended" → Account-specific filters cut.
- C09 [CONFIRMED-DECISION] Steph, 2026-12-20 (PST): "all as recommended" → Accordion query builder everywhere; R01 classic sidebar not built.
- C10 [CONFIRMED-DECISION] Steph, 2026-12-20 (PST): "all as recommended" → Empty state built as drawn; demoed with a query that is really empty.
- C11 [CONFIRMED-DECISION] Steph, 2026-12-20 (PST): "all as recommended" → Real MapLibre map in the Research map card.
- C12 [CONFIRMED-DECISION] Steph, 2026-12-20 (PST): "all as recommended" → Keep "Contributors ▾" (Identifiers / Observers) as in the mock.
- C13 [CONFIRMED-DECISION] Steph, 2026-12-20 (PST): "all as recommended" → "Showing N of M taxa" with paging instead of "Up to 1,000 displayed".
- C14 [CONFIRMED-DECISION] Steph, 2026-12-20 (PST): "all as recommended" → Build "Search this area" (viewport box) and Place; rectangle/circle drawing cut.
- C15 [CONFIRMED-DECISION] Steph, 2026-12-20 (PST): "all as recommended" → Discover: nav "Identify" carries current filters.
- C16 [CONFIRMED-DECISION] Steph, 2026-12-20 (PST): "all as recommended" → Build frame 01 once, from 43:1195.
- C17 [CONFIRMED-DECISION] Steph, 2026-12-20 (PST): "all as recommended" → Taxon autocomplete shows what the API returns, in the mock's row design.
- C18 [CONFIRMED-DECISION] Steph, 2026-12-20 (PST): "all as recommended" → Featured photos = latest Research Grade observations with photos.
- T1 [CONFIRMED-DECISION] Steph, 2026-12-20 (PST): "all as recommended" → Token merges as proposed in docs/tokens.md (#506157→#4c6055, #dbe3d9→#dce3d9, #f3f4ef→#f2f3ee, button radius 7→8).
- T2 [CONFIRMED-DECISION] Steph, 2026-12-20 (PST): "all as recommended" → Checkbox border darkened to #7f9185 (3.3:1); 2 px #286047 focus ring on controls.
- T3 [CONFIRMED-DECISION] Steph, 2026-12-20 (PST): "all as recommended" → 9 px text kept as drawn.

## Open questions

- (Agent, 2026-12-21) Observation records table: "Quality grade" was replaced with a "Research grade" yes/no column at Steph's request (check = Research Grade, blank = not). For the record: in iNaturalist, Needs ID, Casual and Research Grade are the three mutually exclusive values of one property, `quality_grade` [DOCS: https://help.inaturalist.org/en/support/solutions/articles/151000169936]. So a blank cell means "Needs ID or Casual". The inspector and the Data quality filter still show all three grades. Steph to confirm.

- OQ-1 [OBSERVED] The repo was empty and the project folder already held other files (a signed PDF and a screenshots folder), so the repo was cloned into the subfolder `inaturalist-explore-redesign/` instead of into the folder root. This keeps the PDF out of git. HEAD is unborn (no commits on `main`).
- OQ-2 [OBSERVED] Two Discover frames are named "01 · Default global Discover" (43:1195 and 9:39) and render identically. 43:1195 is treated as the canonical frame because it starts the flow.
- OQ-3 [OBSERVED] Research 01 (44:818) uses the classic checkbox sidebar ("Workspace3"); Research 02 onward use the accordion query builder. Per the brief's rule this would follow the frame that appears first, but every later frame (R02–R23, RS1–RS4) uses the accordion. See conflict table in docs/audit.md; resolved by C09.
- OQ-4 [OBSERVED] The prompt names the fixture golden path "a butterfly taxon in California". The Discover mocks use Butterflies and Moths (Lepidoptera) in Yosemite National Park, and the Research mocks use Amphibia in California. Fixtures will record both mock paths so each flow renders on real data.
- OQ-5 Resolved 2026-12-21: see Mock-vs-reality calls.
- OQ-6 Resolved 2026-12-21: see T1–T3.

- (Agent note, 2026-12-21) Steph asked in the build thread for the UI to work down to a 10-inch tablet. Implemented as a layout adaptation below 1280 px (min 768 px); phones remain out of scope. Steph to confirm whether this changes the "desktop web only" scope line above.
- (Agent note, 2026-12-21) Research grade column: Steph chose a green check (Research Grade) and a grey x (Needs ID or Casual) in place of a blank cell. The rank sort options were removed with the Rank column.
