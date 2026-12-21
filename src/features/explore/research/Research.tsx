// Research workspace (Figma R01–R23, RS1–RS4): query builder + dataset workbench.
import { useEffect, useRef, useState } from "react";
import { useFixtureMode } from "../../../api/useDataMode";
import { Download, Info, MoreHorizontal, SlidersHorizontal } from "lucide-react";
import { DEFAULT_FILTERS, type SearchFilters } from "../../../api/types";
import { useObservations, useSpeciesCounts, useIdentifiers, useObservers, type ResultSort } from "../../../api/queries";
import { OBSERVATION_RESULT_WINDOW, SPECIES_COUNT_NOTE } from "../../../api/adapters";
import { buildAtomUrl, buildExportUrl, buildIdentifyUrl, buildLiveExploreUrl, filtersKey, isDefaultFilters } from "../../../lib/filters";
import { Button, LinkButton } from "../../../components/Button";
import { FilterPill } from "../../../components/FilterPill";
import { Menu, MenuLink } from "../../../components/Menu";
import { Notice } from "../../../components/Notice";
import { Tabs } from "../../../components/Tabs";
import { Tooltip } from "../../../components/Tooltip";
import { MapView } from "../map/MapView";
import { densityLegendItems, isNarrow, LegendBox, Swatch } from "../shared";
import { filterChips, nf, placeLabel, plural, taxonLabel } from "../describe";
import { PAGE, useDraft, useNames } from "../useSearch";
import { useExploreUrl, type ResearchView, type ResultTab } from "../urlState";
import { QueryBuilder } from "./QueryBuilder";
import { ObservationTable, PeopleTable, TaxaTable } from "./tables";
import { ObservationInspector, TaxonInspector } from "./inspectors";
import { DataInfoDialog } from "./DataInfoDialog";
import s from "./Research.module.css";

const MAP_DEFAULT = 258; // mock height
const MAP_MIN = 160;
const TABLE_MIN = 200;
const SORT_DESC: ResultSort = { orderBy: "observed_on", order: "desc" };
const SORT_ASC: ResultSort = { orderBy: "observed_on", order: "asc" };

export function Research() {
  const fixtures = useFixtureMode();
  const { filters, ui, commit, setUi } = useExploreUrl();
  const names = useNames(filters);
  const { draft, setDraft, dirty } = useDraft(filters);
  const [resetNotice, setResetNotice] = useState(false);
  const patch = (p: Partial<SearchFilters>) => {
    setResetNotice(false);
    setDraft((d) => ({ ...d, ...p }));
  };
  // Tablet widths: the builder overlays the results, so it starts folded when a query is already applied
  // and folds after Run query (Steph, 2026-12-21; not in mocks, derived).
  const [collapsed, setCollapsed] = useState(() => isNarrow() && (ui.all || !isDefaultFilters(filters)));
  const [inspect, setInspect] = useState<{ kind: "obs" | "taxon"; id: number } | null>(null);
  // Split view: draggable boundary between map and table (Steph, 2026-12-21; not in mocks, derived).
  const panelRef = useRef<HTMLDivElement>(null);
  const mapMax = () => Math.max(MAP_MIN, (panelRef.current?.clientHeight ?? 700) - TABLE_MIN);
  const [mapH, setMapHRaw] = useState(() => Number(sessionStorage.getItem("split-map-h")) || MAP_DEFAULT);
  const setMapH = (next: number | ((h: number) => number)) =>
    setMapHRaw((h) => {
      const v = Math.round(Math.min(mapMax(), Math.max(MAP_MIN, typeof next === "function" ? next(h) : next)));
      sessionStorage.setItem("split-map-h", String(v));
      return v;
    });
  const startSplitDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    const y0 = e.clientY;
    const h0 = mapH;
    // Listen on window so the drag keeps tracking when the pointer leaves the thin handle.
    const move = (ev: PointerEvent) => setMapH(h0 + (ev.clientY - y0));
    const up = (ev: PointerEvent) => {
      move(ev);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      document.body.style.removeProperty("cursor");
      document.body.style.removeProperty("user-select");
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    document.body.style.userSelect = "none";
    document.body.style.cursor = "row-resize";
  };
  const [sortAsc, setSortAsc] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const infoBtnRef = useRef<HTMLButtonElement>(null);
  const viewportRef = useRef<(() => import("../../../api/types").Bounds | undefined) | null>(null);

  const applied = ui.all || !isDefaultFilters(filters);
  const sort = sortAsc ? SORT_ASC : SORT_DESC;
  const maxPage = Math.floor(OBSERVATION_RESULT_WINDOW / PAGE.researchObs);
  const page = Math.min(ui.rpage, maxPage);
  const obs = useObservations(filters, { page, perPage: PAGE.researchObs, sort, enabled: applied });
  const species = useSpeciesCounts(filters, { perPage: PAGE.researchTaxa, enabled: applied });
  const observers = useObservers(filters, { perPage: PAGE.researchPeople, enabled: applied });
  const identifiers = useIdentifiers(filters, { perPage: PAGE.researchPeople, enabled: applied });

  useEffect(() => setInspect(null), [filtersKey(filters), ui.tab]); // eslint-disable-line react-hooks/exhaustive-deps

  const run = () => {
    setResetNotice(false);
    commit(draft, { ws: "research", all: isDefaultFilters(draft) });
    if (isNarrow()) setCollapsed(true);
  };
  const loading = applied && obs.isFetching && obs.isPlaceholderData !== false;
  const firstLoad = applied && !obs.data && obs.isFetching;
  const chips = filterChips(filters, { taxon: names.taxon, place: names.place, longPlace: true });
  const title = applied ? datasetTitle(filters, names) : "Query, inspect, and export biodiversity observation records";
  const empty = applied && obs.data?.total.value === 0 && !obs.isFetching;
  const speciesFailed = applied && species.isError;

  const metric = (q: { data?: { total: { value: number } }; isError: boolean; isFetching: boolean }) => ({
    value: q.isError ? "—" : q.data ? nf.format(q.data.total.value) : "–",
    stale: q.isFetching,
  });
  const metricTab = (value: ResultTab, unit: string, q: Parameters<typeof metric>[0], noun: string, note?: string) => {
    const m = metric(q);
    return {
      value,
      ariaLabel: `${unit}: ${m.value} ${noun}${note ? `. ${note}` : ""}`,
      label: (
        <>
          {note ? (
            <Tooltip content={note}>
              <span className={`${s.mtLabel} ${s.noted}`}>{unit}</span>
            </Tooltip>
          ) : (
            <span className={s.mtLabel}>{unit}</span>
          )}
          <span className={s.mtValue} data-stale={m.stale}>
            {m.value}
          </span>
        </>
      ),
    };
  };
  const tabs: Array<{ value: ResultTab; label: React.ReactNode; ariaLabel: string }> = [
    metricTab("observations", "Observations", obs, "observations"),
    metricTab("species", "Distinct taxa/species", species, "distinct taxa", SPECIES_COUNT_NOTE),
    metricTab("identifiers", "Identifiers", identifiers, "people", "People who added an identification to a matching observation."),
    metricTab("observers", "Observers", observers, "people", "People who made a matching observation."),
  ];

  const showMap = ui.tab === "observations" && ui.view !== "table";
  const showTable = ui.tab !== "observations" || ui.view !== "map";

  return (
    <div className={s.page}>
      <div className={s.body} data-builder={collapsed ? "collapsed" : "open"}>
        {collapsed ? (
          <div className={s.collapsedBar}>
            <Button variant="quiet" size="sm" onClick={() => setCollapsed(false)} aria-label="Show query builder">
              <SlidersHorizontal size={14} aria-hidden="true" /> Query
            </Button>
          </div>
        ) : (
          <QueryBuilder
            draft={draft}
            patch={patch}
            dirty={dirty}
            resetNotice={resetNotice}
            names={names}
            committed={filters}
            running={loading || firstLoad}
            onRun={run}
            onReset={() => {
              setDraft({ ...DEFAULT_FILTERS, qualityGrades: [], iconicTaxa: [] });
              setResetNotice(applied);
            }}
            onWorkspace={(w) => setUi({ ws: w }, "push")}
            onCollapse={() => setCollapsed(true)}
            onUseViewport={() => {
              const b = viewportRef.current?.();
              if (b) patch({ bounds: b, placeId: undefined, circle: undefined });
            }}
          />
        )}

        <div className={s.workspace}>
          <header className={s.header}>
            <div className={s.headText}>
              {applied && (loading || firstLoad) && (
                <p className={s.eyebrowRow}>
                  <span className={s.tag}>Query submitted</span>
                </p>
              )}
              <h2 className={s.title}>{title}</h2>
              {applied && (
                <div className={s.chips}>
                  <span className={s.chipsLabel}>Applied filters:</span>
                  {chips.length ? (
                    chips.map((c) => <FilterPill key={c.key} className={s.appliedChip} label={c.key === "date" ? `Date observed: ${c.label}` : c.label} />)
                  ) : (
                    <FilterPill className={s.appliedChip} label="All verifiable observations" />
                  )}
                </div>
              )}
            </div>
            <div className={s.headActions}>
              {applied && (
                <LinkButton href={buildIdentifyUrl(filters)} external variant="secondary" size="sm" title="Opens iNaturalist Identify in a new tab with these filters">
                  Open in Identify
                </LinkButton>
              )}
              <LinkButton href={buildExportUrl(filters)} external variant={applied ? "cta" : "quiet"} size="sm" title="Opens the iNaturalist export page in a new tab with these filters (sign-in required there)">
                <Download size={14} aria-hidden="true" /> Export data
              </LinkButton>
              {applied && (
                <Menu
                  trigger={
                    <button type="button" className={s.more} aria-label="More dataset actions">
                      <MoreHorizontal size={18} aria-hidden="true" />
                    </button>
                  }
                >
                  <MenuLink href={buildAtomUrl(filters)}>Atom feed ↗</MenuLink>
                  <MenuLink href={buildLiveExploreUrl(filters)}>Open this search on iNaturalist ↗</MenuLink>
                </Menu>
              )}
            </div>
          </header>

          {!applied ? (
            <Landing viewportRef={viewportRef} />
          ) : (
            <>
              {dirty && !resetNotice && (
                <Notice tone="warning" className={s.banner}>
                  You have unapplied query changes. Results below still use the applied criteria.
                </Notice>
              )}
              {speciesFailed && (
                <Notice tone="danger" role="alert" className={s.banner}>
                  <strong>Species counts unavailable.</strong> The map and observations are still available.{" "}
                  <button type="button" className={s.inlineBtn} onClick={() => void species.refetch()}>
                    Retry
                  </button>
                </Notice>
              )}

              <div className={s.metricsRow}>
                <section className={s.metrics} aria-label="Dataset metrics and result categories">
                  <Tabs<ResultTab>
                    label="Result categories"
                    idBase="rtabs"
                    value={ui.tab}
                    tabs={tabs}
                    onChange={(t) => setUi({ tab: t })}
                    className={s.metricTabs}
                    tabClassName={s.metricTab}
                  />
                  {(loading || firstLoad) && <p className="visually-hidden" role="status">Loading metrics…</p>}
                  {/* No tooltip: focus returns here when the dialog closes, which left a "Data information" pill on screen. */}
                  <button ref={infoBtnRef} type="button" className={s.infoBtn} aria-label="Data information" onClick={() => setInfoOpen(true)}>
                    <Info size={14} aria-hidden="true" />
                  </button>
                </section>
                {ui.tab === "observations" && (
                  <div className={s.views} role="group" aria-label="Layout">
                    {(["split", "map", "table"] as ResearchView[]).map((v) => (
                      <button key={v} type="button" className={s.viewBtn} aria-pressed={ui.view === v} onClick={() => {
                          setUi({ view: v });
                          if (v === "map" && inspect?.kind === "obs") setInspect(null);
                        }}>
                        {v === "split" ? "Split" : v === "map" ? "Map" : "Table"}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div
                id="rtabs-panel"
                ref={panelRef}
                role="tabpanel"
                aria-labelledby={`rtabs-tab-${ui.tab}`}
                className={s.panel}
                data-view={ui.tab === "observations" ? ui.view : "table"}
                style={{ "--map-h": `${mapH}px` } as React.CSSProperties}
              >
                {showMap && (
                  <MapView
                    className={s.mapCard}
                    controls="compact"
                    markerStyle="dot"
                    label="Map of the applied dataset: observation density and the records on this table page"
                    filters={filters}
                    place={names.place}
                    // Map-only view has no table, so no table-page dots (Steph, 2026-12-21).
                    observations={ui.view === "map" ? undefined : obs.data?.items}
                    selectedId={ui.view !== "map" && inspect?.kind === "obs" ? inspect.id : undefined}
                    onSelect={(id) => setInspect(id === undefined ? null : { kind: "obs", id })}
                    viewportRef={viewportRef}
                    fitPadding={{ top: 40, bottom: 40, left: 40, right: 40 }}
                  >
                    <p className={s.mapTag}>
                      <span className={s.mapTagIcon} aria-hidden="true" />
                      {filters.placeId !== undefined ? `Applied boundary · ${names.place?.name ?? "loading"}` : filters.bounds ? "Applied map area" : "Worldwide"}
                    </p>
                    <div className={s.mapLegend}>
                      <LegendBox
                        title="Legend"
                        items={[
                          ...densityLegendItems(fixtures, obs.data?.total.value),
                          ...(ui.view === "map"
                            ? []
                            : [
                                { key: "i", swatch: Swatch.dot, label: obs.data ? `${plural(obs.data.items.length, "record", "records")} on this table page` : "Records on this table page" },
                                { key: "s", swatch: Swatch.selected, label: "Selected" },
                              ]),
                        ]}
                      />
                    </div>
                  </MapView>
                )}
                {showMap && showTable && (
                  <div
                    className={s.splitter}
                    role="separator"
                    aria-orientation="horizontal"
                    aria-label="Resize map and table"
                    aria-valuemin={MAP_MIN}
                    aria-valuemax={mapMax()}
                    aria-valuenow={mapH}
                    tabIndex={0}
                    title="Drag to resize. Arrow keys also work."
                    onPointerDown={startSplitDrag}
                    onDoubleClick={() => setMapH(MAP_DEFAULT)}
                    onKeyDown={(e) => {
                      const step = e.shiftKey ? 64 : 16;
                      if (e.key === "ArrowDown") setMapH((h) => h + step);
                      else if (e.key === "ArrowUp") setMapH((h) => h - step);
                      else if (e.key === "Home") setMapH(MAP_MIN);
                      else if (e.key === "End") setMapH(mapMax());
                      else return;
                      e.preventDefault();
                    }}
                  />
                )}
                {showTable &&
                  (empty ? (
                    <EmptyDataset onEdit={() => setCollapsed(false)} onReset={() => commit({ ...DEFAULT_FILTERS, qualityGrades: [], iconicTaxa: [] }, { ws: "research" })} />
                  ) : ui.tab === "observations" ? (
                    <ObservationTable
                      query={obs}
                      page={page}
                      perPage={PAGE.researchObs}
                      maxPage={maxPage}
                      sortAsc={sortAsc}
                      onSort={() => setSortAsc((a) => !a)}
                      onPage={(p) => setUi({ rpage: p }, "push")}
                      selectedId={inspect?.kind === "obs" ? inspect.id : undefined}
                      onSelect={(id) => setInspect((cur) => (cur?.kind === "obs" && cur.id === id ? null : { kind: "obs", id }))}
                    />
                  ) : ui.tab === "species" ? (
                    <TaxaTable filters={filters} total={species.data?.total.value} selectedId={inspect?.kind === "taxon" ? inspect.id : undefined} onSelect={(id) => setInspect((cur) => (cur?.kind === "taxon" && cur.id === id ? null : { kind: "taxon", id }))} />
                  ) : (
                    <PeopleTable which={ui.tab} filters={filters} />
                  ))}
              </div>
            </>
          )}
        </div>

        {inspect?.kind === "obs" && obs.data?.items.find((o) => o.id === inspect.id) && (
          <ObservationInspector obs={obs.data.items.find((o) => o.id === inspect.id)!} onClose={() => setInspect(null)} />
        )}
        {inspect?.kind === "taxon" && <TaxonInspector filters={filters} taxonId={inspect.id} onClose={() => setInspect(null)} />}
      </div>
      <DataInfoDialog open={infoOpen} onOpenChange={setInfoOpen} returnFocusRef={infoBtnRef} />
    </div>
  );
}

function datasetTitle(f: SearchFilters, n: { taxon: import("../../../api/types").Taxon | null; place: import("../../../api/types").Place | null }) {
  const what = f.taxonId !== undefined ? (taxonLabel(n.taxon) ?? "…") : "all organisms";
  const where = f.placeId !== undefined || f.bounds || f.circle ? ` in ${placeLabel(f, { place: n.place })}` : "";
  return `Observations of ${what}${where}`;
}

function Landing({ viewportRef }: { viewportRef: React.MutableRefObject<(() => import("../../../api/types").Bounds | undefined) | null> }) {
  return (
    <>
      <div className={s.previewBar}>
        <span>Geographic preview</span>
        <span className={s.previewNote}>Map movement does not filter results</span>
      </div>
      <MapView className={s.landingMap} controls="compact" label="World map preview. No query applied." viewportRef={viewportRef}>
        <p className={s.mapTag}>World · no query applied</p>
        <div className={s.mapLegend}>
          <LegendBox title="Legend" items={[{ key: "n", swatch: null, label: "No observation layer" }]} />
        </div>
      </MapView>
    </>
  );
}

function EmptyDataset({ onEdit, onReset }: { onEdit: () => void; onReset: () => void }) {
  return (
    <section className={s.empty} aria-labelledby="empty-title">
      <h3 id="empty-title" className={s.buildTitle}>
        No observations match your query
      </h3>
      <p className={s.buildText}>No documented records does not establish absence. Try a broader area, a longer date range, or fewer criteria.</p>
      <div className={s.buildActions}>
        <Button variant="primary" size="sm" onClick={onEdit}>
          Edit query
        </Button>
        <Button variant="neutral" size="sm" onClick={onReset}>
          Reset criteria
        </Button>
      </div>
    </section>
  );
}

