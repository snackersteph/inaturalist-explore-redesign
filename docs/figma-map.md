# Figma map: "Redesigned screens" page

Source: Figma file `15TrMizqdCH78R2N8WID1d`, page node `1:34305` ("Redesigned screens").
Read through the Figma connector (`get_metadata`, `get_screenshot`) on 2026-12-20. Only this page was read.
All frames are 1440 × 900 unless noted. Reference PNGs (1440 px wide) were saved **outside the repo** at
`../figma-screens/` so they are not committed.

Evidence label for every row: [OBSERVED] in the Figma file (design intent, not live iNaturalist behavior).

## Reusable components (section `44:2171`)

| Name | Node id | What it is |
|---|---|---|
| Global navigation | 20:41 | iNaturalist top bar: logo, Explore (active), Your Observations, Community ▾, Identify, More ▾, site search, Upload button, notifications bell, avatar menu. 1440 × 64. |
| Research / Primary, Secondary, Quiet, Disabled button | 44:2172 / 44:2174 / 44:2176 / 44:2178 | Button variants (filled green, outlined, quiet tint, disabled). |
| Research assets / California results, draft boundary, no points | 44:2180 / 44:2182 / 44:2184 | **Static map images** used as the Research map in the mocks. |
| Research assets / 4 amphibian photos | 44:2186 – 44:2192 | Photos used in the illustrative table rows. |
| Explore / Sidebar · Workspace=Discover | 63:2572 | Discover sidebar (308 × 576). |
| Explore / Sidebar · Workspace=Workspace3 | 61:2668 | Classic "Show" checkbox list sidebar (308 × 1077) that mirrors the live Filters menu. Used only in Research 01. |

## Discover flow (section `7:4`): Lepidoptera in Yosemite National Park

| # | Frame name | Node id | Flow | What it shows |
|---|---|---|---|---|
| 01 | 01 · Default global Discover | 43:1195 | Discover | Landing. Sidebar (Discover/Research switch, "What are you looking for?", "Where?" + "Choose on map", "When?" Any time, Organism origin segmented Any/Wild/Captive, Media checkboxes Has photos/Has sounds, Reset + Search). World map with 10 featured Research Grade photo markers, "Community activity" header card, legend (Featured observation, Observation density), map controls (+, −, locate, fullscreen, layers). Footer attribution "Basemap: Natural Earth · Featured photos: iNaturalist contributors". |
| 01b | 01 · Default global Discover (duplicate) | 9:39 | Discover | Same name and identical render to 43:1195; sits at the end of the canvas (y=4128). Treated as a duplicate. See Open questions. |
| 02 | 02 · Species autocomplete | 20:3 | Discover | Taxon input focused with "Butter"; dropdown rows with photo, common name, italic scientific name, rank (Butterflies and Moths / Lepidoptera / Order; Butterflies / Papilionoidea / Superfamily; Buttercups / Ranunculus / Genus). |
| 03 | 03 · Location autocomplete | 20:4 | Discover | Place input "Yosem"; rows: Yosemite National Park (California, United States · National park), Yosemite Valley (Valley), Yosemite West (Locality). |
| 04 | 04 · Date selection | 20:5 | Discover | "Date observed" popover: segmented Any time / Specific date / Date range / Months; month grid Jan–Dec with Mar–Jun selected; note "Dates refer to when the organism was observed, not when it was uploaded."; Done. Place field shows helper "National park boundary". |
| 05 | 05 · Draft search | 20:6 | Discover | Draft: When = March–June, origin = Wild, Has photos checked (helper "Photo required"). Map still global, nothing applied yet. |
| 06 | 06 · Search loading | 20:7 | Discover | Applied-filters chip bar "APPLIED FILTERS · LOADING" with removable chips + Edit; "Updating the map…" toast; Search button "Searching…"; right-hand "Field guide" panel (384 wide) with title, place, "Finding matching observations…", tabs Observations / Species / Contributors ▾, skeleton cards. |
| 07 | 07 · Filtered map and field guide | 20:8 | Discover | Results. Map zoomed to Yosemite with park boundary, numbered clusters and photo markers; legend Search boundary / Observation cluster / Observation; attribution "Basemap: Esri & contributors · Park boundary: © OpenStreetMap contributors". Field guide: "56 observations · 29 species", "OBSERVATION ENTRIES", Sort ▾, large photo cards (photo count badge, common name, scientific name, date · place, Research Grade badge, "by user"), footer "Showing 2 of 56 observations" + Load more. |
| 08 | 08 · Map marker hover | 20:9 | Discover | Hover tooltip on a photo marker: thumbnail, common + scientific name, "Observed Jun 28, 2026". |
| 09 | 09 · Selected map observation | 20:10 | Discover | Clicked marker: popup with "View observation ↗"; matching card in list gets "Selected" tag, outline and a "View observation ↗" link. |
| 10 | 10 · Selected field guide observation | 20:11 | Discover | Reverse: card selected in list, map popup opens on its marker. |
| 11 | 11 · Species browsing | 20:12 | Discover | Species tab: "DOCUMENTED SPECIES", rows with square photo, common name, scientific name, "N observations", chevron; note "Observation counts are documented encounters, not population estimates."; "Showing 4 of 29 species" + Load more. |
| 12 | 12 · Collapsed field guide | 20:13 | Discover | Field guide collapsed to a pill "‹ Field guide · 56 observations" top-right; map takes full width. |
| 13 | 13 · Refining an existing search | 20:14 | Discover | Draft change (July–September) not yet applied: yellow notice "You have unapplied search changes." at top of sidebar; chips and results still show March–June. |
| 14 | 14 · Search this area | 20:15 | Discover | Map panned: "Search this area" button, dashed "DRAFT MAP AREA" rectangle; Where? field shows "Current map area" with helper "Draft extent · see dashed outline"; notice "Map area staged. Search to apply."; legend Applied park boundary / Draft map area / Observation. Field guide collapsed. |
| 15 | 15 · No matching observations | 20:16 | Discover | Empty: When = January; "0 observations · 0 species"; empty card "No observations found", explanation, suggestions, Edit search + Reset filters. Map shows boundary only. |
| 16 | 16 · Search error | 20:17 | Discover | Error: chip bar "REQUESTED FILTERS · FAILED" (July–September); map toast "Showing previous results · March–June"; field guide "Latest search failed", error card "We couldn't load your observations", note that the map shows previous results, Retry. |

## Research flow (section `70:8540`): Amphibia in California, 2020–2025, Research Grade, Wild, photos

| # | Frame name | Node id | Flow | What it shows |
|---|---|---|---|---|
| R01 | Research 01 · Default Research landing | 44:818 | Research | Landing. Sub-bar "BIODIVERSITY RESEARCH WORKSPACE". Sidebar uses the **classic checkbox list** (Show: Wild, Captive, Verifiable, Research Grade, Needs ID, Threatened, Introduced, Popular, Has Sounds, Has Photos, Your Observations; Description/Tags; Categories icon grid; Rank High/Low; Sort By; Date Observed radios; Person; …), Reset + Run query. Main: "Explore observation data", Export data (top right), "Geographic preview · Map movement does not filter results", world map "World · no query applied", Map layers, zoom, legend "No observation layer", "Build your research dataset" card with "Browse query filters". |
| R02 | Research 02 · Expanded query builder | 44:875 | Research | Sidebar switches to **accordion query builder**: Taxonomy (search, iconic category, highest/lowest rank), Geography (place search + Viewport / Rectangle / Circle), Date observed, Data quality (Research Grade / Needs ID / Casual + definitions), Biological characteristics (organism status, native/introduced, threatened), Evidence and media, Licensing (observation license, photo license), Community and projects (observer, project, "Sign in for account-specific filters."), Additional criteria (description, tags). Notice "You have unapplied query changes." |
| R03 | Research 03 · Taxonomic autocomplete | 44:932 | Research | "Amphib" → Amphibia (Amphibians · Class · Vertebrata), Anura, Caudata; keyboard hint "↑ ↓ Navigate ↵ Select". Collapsed sections show summaries (Worldwide, Any time, Verifiable, Any origin…). |
| R04 | Research 04 · Geographic boundary configuration | 44:989 | Research | Place "California, United States · iNaturalist Place · administrative boundary"; draft dashed boundary on map; "Draft boundary" tag; legend "Draft, not applied"; "Clear geographic boundary". |
| R05 | Research 05 · Date and quality configuration | 44:1046 | Research | Date range From Jan 1, 2020 To Dec 31, 2025; "Research Grade criteria"; "Not a confidence score."; Wild radio; Has photographs checked. |
| R06 | Research 06 · Completed draft query | 44:1103 | Research | All sections collapsed with summaries + count badges; still draft. |
| R07 | Research 07 · Query loading | 44:1160 | Research | "Query submitted" tag, title "Amphibian observations in California", submitted chips, metric dashes ("Loading metrics…"), tabs with dash counts, "Submitted boundary · loading observations", "Retrieving observation records". Run query → "Running query…". |
| R08 | Research 08 · Dataset overview | 44:1217 | Research | Results: "RESEARCH DATASET · Illustrative dataset" tag, title, date line, Applied chips; Open in Identify / Export data / ••• actions; metrics row (Observations, Distinct taxa, Identifiers, Observers) + "Data information"; tabs with counts; view switch Split / Map / Table; map with applied boundary, density, individual + selected marker; table "Observation records" (ID, Photo, Scientific/common, Rank, Observed ↓, Location, Quality grade, Observer, Media) with **fictional DEMO-#### rows**; footer "Page 1 · 50 per page · 24,681 matching observations" + pager. |
| R09 | Research 09 · Expanded map | 44:1274 | Research | Map view: map fills workspace, "↕ Split view", note "Documented encounters, not population density". |
| R10 | Research 10 · Expanded data table | 44:1331 | Research | Table view: table fills workspace, "↕ Restore map". |
| R11 | Research 11 · Observation record inspector | 44:1388 | Research | Right inspector (≈334 wide): photo with attribution + license link, observation vs community taxon, rank and ancestry, date observed/submitted, place, public coordinates "Location obscured", positional accuracy, geoprivacy, quality grade, observer, identifications, provenance/licensing, annotations; "Original record ↗", "Taxon page ↗". |
| R12 | Research 12 · Taxonomic aggregation | 44:1446 | Research | Taxa / Species tab: table Photo, Scientific/common, Rank, Observation count, Relative records bar; footer "48 distinct taxa · Up to 1,000 displayed · Counts are records, not abundance" + "ⓘ Count semantics". |
| R13 | Research 13 · Taxon inspector | 44:1503 | Research | Right inspector for a taxon: representative media + license, matching records, rank, ancestry, names, "Count meaning". |
| R14 | Research 14 · Identifiers aggregation | 44:1561 | Research | Identifiers tab: Rank, Profile initials, Username, Identifications, Relative contributions; footer "Current dataset only · Counts do not measure identification accuracy". |
| R15 | Research 15 · Observers aggregation | 44:1618 | Research | Observers tab: Rank, Profile, Username, Observations, Species / relative records bar; footer "Ranked by matching records · Observer effort varies". |
| R16 | Research 16 · Refining an applied query | 44:1675 | Research | Draft date change; banner "Unapplied date change: Jan 2024 – Dec 2025. Results below still use Jan 2020 – Dec 2025." |
| R17 | Research 17 · Data interpretation | 44:1732 | Research | "Data information" side panel (450 × 660) over scrim: sampling bias, geographic coverage, taxonomic representation, Research Grade meaning, geographic accuracy, licenses, dataset changes. |
| R18 | Research 18 · Configure CSV export | 44:1789 | Research | Modal (710 × 724): query summary, format CSV, column checkboxes, limits and privacy note, GBIF citation box, Cancel / Create CSV export. |
| R19 | Research 19 · Export processing | 44:1846 | Research | Modal "Preparing your dataset", "Processing · no estimate available". |
| R20 | Research 20 · Export available | 44:1903 | Research | Modal "Your dataset is ready", "No live export was generated." |
| R21 | Research 21 · No matching observations | 44:1960 | Research | Empty: 0 observations; "No observations match your query"; "No documented records does not establish absence."; Edit query / Reset criteria; legend "Applied area · no matching records". |
| R22 | Research 22 · Partial data error | 44:2017 | Research | Partial failure: Distinct taxa "—", Taxa tab "—", banner "Species counts unavailable · The map and observations are still available." + Retry. |
| R23 | Research 23 · Refined dataset | 44:2074 | Research | Applied refinement 2024–2025 with new totals. |
| RS1 | Research support · Refreshing the refined dataset | 44:10323 | Research | Loading state for the refinement (same layout as R07). |
| RS2 | Research support · Return to Discover with applied filters | 44:12477 | Research → Discover | Switching to Discover keeps the query: Discover sidebar filled (Amphibia, California, Jan 2020 – Dec 2025, Wild, Has photos) plus a box "Additional Research filters are applied · Research Grade · No filters were dropped." + "Review applied criteria"; header card "APPLIED RESEARCH QUERY". |
| RS3 | Research support · Collapsed query builder | 44:11209 | Research | Sidebar collapsed; Explore nav bar grows to 56 px with a "Query" button; workspace full width. |
| RS4 | Research support · Query reset draft | 44:10561 | Research | After Reset: "Defaults restored. Previous results stay applied." Data quality default "✓ Verifiable observations"; "Browse all filters ↗". |

## Research overlays (prototype annotations, 378 wide, below the flow)

These are small popovers that annotate prototype limits. They are design notes as much as UI.

| Name | Node id | Content (summary) |
|---|---|---|
| Dataset actions | 44:11106 | "•••" menu: Atom feed ↗, Preview zero matches, Preview partial results error. |
| Open in Identify | 44:11118 | Note that Identify defaults to unreviewed Needs ID and will not show the Research Grade dataset unchanged; "Continue to Identify ↗". |
| Map layers | 44:11126 | Note: one layer illustrated; Close layers. |
| Observation order | 44:11134 | Sort note: observed date, can also sort by date submitted. |
| Server-side pagination | 44:11142 | Note: next page retrieved without changing the query. |
| CSV download | 44:11150 | Note: illustrative export only. |
| Illustrative record | 44:11158 | Note: DEMO-0148 is fictional. |
| Run a global query | 44:11166 | Note: no taxon/place/date required; verifiable default applies. |
| Date observed / Observation quality / Organism status / Evidence and media | 44:11683 / 44:11691 / 44:11699 / 44:11707 | Small popover variants of those filters with "Use these settings". |
