// Discover workspace (Figma flow 01–16): map-first, floating draft sidebar, field guide panel.
import { useEffect, useMemo, useRef, useState } from "react";
import { useFixtureMode } from "../../../api/useDataMode";
import { ArrowLeftToLine, ChevronLeft, CircleAlert, Info, Loader, Pencil, Search, SlidersHorizontal } from "lucide-react";
import { DEFAULT_FILTERS, type Bounds, type Observation, type SearchFilters } from "../../../api/types";
import { useObservations } from "../../../api/queries";
import { filtersKey, isDefaultFilters } from "../../../lib/filters";
import { Button } from "../../../components/Button";
import { FilterPill } from "../../../components/FilterPill";
import { Notice } from "../../../components/Notice";
import { MapView } from "../map/MapView";
import { densityLegendItems, isNarrow, LegendBox, Swatch, WorkspaceSwitch } from "../shared";
import { DateField, MediaField, OriginField, PlaceField, TaxonField } from "../fields";
import { dateLabel, filterChips, placeLabel, plural, researchOnlyChips, taxonLabel } from "../describe";
import { PAGE, useCounts, useDraft, useNames } from "../useSearch";
import { useExploreUrl } from "../urlState";
import { FieldGuide } from "./FieldGuide";
import { ObservationNotes } from "./ObservationNotes";
import uiCss from "../../../components/ui.module.css";
import s from "./Discover.module.css";

const FEATURED: SearchFilters = { ...DEFAULT_FILTERS, qualityGrades: ["research"], photos: true };


export function Discover() {
  const fixtures = useFixtureMode();
  const { filters, ui, commit, setUi } = useExploreUrl();
  const names = useNames(filters);
  const { draft, setDraft, dirty, reset } = useDraft(filters);
  const patch = (p: Partial<SearchFilters>) => setDraft((d) => ({ ...d, ...p }));
  const applied = !isDefaultFilters(filters);
  const counts = useCounts(filters, { obs: PAGE.discoverObs, species: PAGE.species, people: PAGE.people });
  const featured = useObservations(FEATURED, { page: 1, perPage: 10, sort: { orderBy: "created_at", order: "desc" }, enabled: !applied });
  const [guideOpen, setGuideOpen] = useState(true);
  // Tablet widths: the search panel can fold away so the map stays usable (Steph, 2026-12-21; not in mocks, derived).
  const [sideCollapsed, setSideCollapsed] = useState(() => applied && isNarrow());
  const showSideRef = useRef<HTMLButtonElement>(null);
  const collapseSide = (v: boolean) => {
    setSideCollapsed(v);
    requestAnimationFrame(() => (v ? showSideRef.current?.focus() : firstFieldRef.current?.querySelector("input")?.focus()));
  };
  const [selectedId, setSelectedId] = useState<number>();
  // A map pin opens field notes for that observation in the side panel (Steph, 2026-12-21).
  const [notesId, setNotesId] = useState<number>();
  const [extraPages, setExtraPages] = useState<Observation[]>([]);
  const firstFieldRef = useRef<HTMLDivElement>(null);

  // Keep the last successful page for the map, so a failed search shows previous results (frame 16).
  const lastGood = useRef<{ key: string; label: string; items: Observation[] } | null>(null);
  const obs = counts.observations;
  if (obs.data && !obs.isError && !obs.isPlaceholderData) {
    lastGood.current = { key: "applied", label: dateLabel(filters.date), items: obs.data.items };
  }
  useEffect(() => {
    setSelectedId(undefined);
    setExtraPages([]);
  }, [filtersKey(filters)]);

  const stagedArea = draft.bounds && JSON.stringify(draft.bounds) !== JSON.stringify(filters.bounds) ? draft.bounds : undefined;
  const loading = applied && (obs.isFetching || counts.species.isFetching) && !obs.isError;
  const failed = applied && obs.isError;

  const onSearch = () => {
    commit(draft, { ws: "discover" });
    if (isNarrow()) setSideCollapsed(true); // results open in the field guide; give the map room
  };
  const onReset = () => setDraft({ ...DEFAULT_FILTERS, qualityGrades: [], iconicTaxa: [] });
  const onSearchArea = (b: Bounds) => setDraft((d) => ({ ...d, bounds: b, placeId: undefined, circle: undefined }));

  const chips = filterChips(filters, { taxon: names.taxon, place: names.place });
  const researchExtras = researchOnlyChips(filters, { taxon: names.taxon, place: names.place });
  const mapObs = failed ? (lastGood.current?.items ?? []) : applied ? [...(obs.data?.items ?? []), ...extraPages] : (featured.data?.items ?? []);
  const notesObs = notesId !== undefined ? mapObs.find((o) => o.id === notesId) : undefined;
  const closeNotes = () => {
    setNotesId(undefined);
    if (applied) setGuideOpen(false);
    else setSelectedId(undefined);
  };

  const legend = useMemo(() => {
    if (!applied) return [
      { key: "f", swatch: Swatch.photo, label: "Featured observation" },
      ...densityLegendItems(fixtures),
    ];
    const items = [];
    if (filters.placeId !== undefined) items.push({ key: "b", swatch: Swatch.boundary, label: "Applied iNaturalist Place boundary" });
    if (filters.bounds) items.push({ key: "b", swatch: Swatch.boundary, label: "Applied map area" });
    if (stagedArea) items.push({ key: "dr", swatch: Swatch.draft, label: "Draft map area" });
    items.push(...densityLegendItems(fixtures, obs.data?.total.value));
    items.push({ key: "o", swatch: Swatch.photo, label: "Observation on this page" });
    return items;
  }, [applied, filters.placeId, filters.bounds, stagedArea, fixtures, obs.data?.total.value]);

  return (
    <div className={s.layout}>
      <div className={s.mapArea} data-sidebar={sideCollapsed ? "collapsed" : "open"}>
        <MapView
          className={s.map}
          label={applied ? "Map of the applied search: observation density and photo markers for the listed observations" : "World map with recently observed Research Grade observations"}
          filters={applied ? filters : DEFAULT_FILTERS}
          place={applied ? names.place : null}
          draftBounds={stagedArea}
          observations={mapObs}
          selectedId={selectedId}
          onSelect={(id) => {
            setSelectedId(id);
            setNotesId(id);
            if (id !== undefined) setGuideOpen(true);
          }}
          onSearchArea={onSearchArea}
          onMapClick={notesObs ? closeNotes : undefined} // click outside the notes to close them
          fitPadding={{ top: 140, bottom: 110, left: sideCollapsed ? 40 : 360, right: 80 }}
        >
          {/* sidebar */}
          {sideCollapsed && (
            <button ref={showSideRef} type="button" className={s.sidePill} onClick={() => collapseSide(false)} aria-expanded="false" aria-controls="discover-sidebar">
              <SlidersHorizontal size={15} aria-hidden="true" />
              Edit search
            </button>
          )}
          <aside id="discover-sidebar" className={s.sidebar} aria-label="Explore search" hidden={sideCollapsed}>
            <div className={s.titleRow}>
              <h1 className={s.title}>Explore</h1>
              <button type="button" className={`${uiCss.iconBtn} ${s.sideCollapse}`} onClick={() => collapseSide(true)} aria-label="Hide search panel" aria-expanded="true" aria-controls="discover-sidebar">
                <ChevronLeft size={14} aria-hidden="true" />
              </button>
            </div>
            <WorkspaceSwitch value="discover" onChange={(w) => setUi({ ws: w }, "push")} />
            <form
              className={s.form}
              onSubmit={(e) => {
                e.preventDefault();
                onSearch();
              }}
              aria-describedby="discover-draft-note"
            >
              {stagedArea ? (
                <Notice tone="warning">Map area staged. Search to apply.</Notice>
              ) : dirty && applied ? (
                <Notice tone="warning">You have unapplied search changes.</Notice>
              ) : null}
              {researchExtras.length > 0 && (
                <Notice tone="info" role="note">
                  Additional Research filters are applied: {researchExtras.map((c) => c.label).join(" · ")}. No filters were dropped.{" "}
                  <button type="button" className={s.inlineLink} onClick={() => setUi({ ws: "research" }, "push")}>
                    Review applied criteria
                  </button>
                </Notice>
              )}
              <p id="discover-draft-note" className="visually-hidden">
                Changes apply only when you press Search.
              </p>
              <div ref={firstFieldRef}>
                <TaxonField draft={draft} patch={patch} selected={draft.taxonId === filters.taxonId ? names.taxon : undefined} />
              </div>
              <div>
                <PlaceField
                  draft={draft}
                  patch={patch}
                  committedPlace={names.place}
                  helper={
                    draft.bounds
                      ? stagedArea
                        ? "Draft extent · see dashed outline"
                        : "Applied map area"
                      : draft.placeId !== undefined
                        ? "iNaturalist Place boundary"
                        : undefined
                  }
                />
                {draft.placeId === undefined && !draft.bounds && (
                  <p className={s.mapHint}>
                    Or move the map and choose <strong>Search this area</strong>.
                  </p>
                )}
              </div>
              <DateField value={draft.date} onChange={(d) => patch({ date: d })} />
              <OriginField value={draft.captive} onChange={(v) => patch({ captive: v })} />
              <MediaField draft={draft} patch={patch} />
              <hr className={s.divider} />
              <div className={s.actions}>
                <Button variant="neutral" onClick={onReset} style={{ width: 60 }}>
                  Reset
                </Button>
                <Button type="submit" variant="primary" block aria-disabled={loading} className={loading ? s.searching : undefined}>
                  {loading ? <Loader size={16} className={s.spin} aria-hidden="true" /> : <Search size={16} aria-hidden="true" />}
                  {loading ? "Searching…" : "Search"}
                </Button>
              </div>
            </form>
          </aside>

          {/* applied filters or landing card */}
          {applied ? (
            <section className={s.applied} aria-label="Applied filters">
              <p className={s.appliedHead}>
                <span className={s.dot} data-state={failed ? "failed" : loading ? "loading" : "ok"} aria-hidden="true" />
                {failed ? "Requested filters · Failed" : loading ? "Applied filters · Loading" : "Applied filters"}
              </p>
              <div className={s.chips}>
                {chips.map((c) => (
                  <FilterPill key={c.key} label={c.label} onRemove={() => setDraft(c.remove(draft))} removeLabel={`Remove ${c.label} from the draft search`} />
                ))}
                <button
                  type="button"
                  className={s.edit}
                  onClick={() => (sideCollapsed ? collapseSide(false) : firstFieldRef.current?.querySelector("input")?.focus())}
                >
                  <Pencil size={12} aria-hidden="true" />
                  Edit
                </button>
              </div>
            </section>
          ) : (
            <section className={s.landing} aria-labelledby="landing-title">
              <p className={s.landingEyebrow}>
                <span className={s.dot} data-state="ok" aria-hidden="true" />
                Community activity
              </p>
              <h2 id="landing-title" className={s.landingTitle}>
                Recently observed around the world
              </h2>
              <p className={s.landingSub}>
                {featured.data ? `${featured.data.items.length} recent Research Grade observations with photos` : featured.isError ? "Recent observations could not be loaded" : "Loading recent observations…"}
              </p>
            </section>
          )}

          {applied && loading && (
            <p className={s.toast} role="status">
              <Info size={13} aria-hidden="true" /> Updating the map…
            </p>
          )}
          {failed && lastGood.current && (
            <p className={s.toast} role="status">
              <Info size={13} aria-hidden="true" /> Showing previous results · {lastGood.current.label}
            </p>
          )}

          <div className={s.legend}>
            <LegendBox items={legend} />
          </div>

          {applied && !guideOpen && (
            <button type="button" className={s.guidePill} onClick={() => setGuideOpen(true)} aria-expanded="false" aria-controls="field-guide">
              <ChevronLeft size={15} aria-hidden="true" />
              Field guide · {obs.data ? plural(obs.data.total.value, "observation", "observations") : "loading"}
            </button>
          )}
        </MapView>
      </div>

      {guideOpen && notesObs && (
        <ObservationNotes
          obs={notesObs}
          backLabel={applied ? "Back to field guide" : undefined} // only the corner button closes (Steph, 2026-12-21)
          onBack={() => {
            setNotesId(undefined);
            if (!applied) setSelectedId(undefined);
          }}
          onCollapse={closeNotes}
          collapseIcon={<ArrowLeftToLine size={16} aria-hidden="true" style={{ transform: "scaleX(-1)" }} />}
        />
      )}
      {applied && guideOpen && (
        <FieldGuide
          hidden={!!notesObs}
          id="field-guide"
          filters={filters}
          title={filters.taxonId !== undefined ? (taxonLabel(names.taxon) ?? "Loading taxon…") : "All organisms"}
          placeText={placeLabel(filters, { place: names.place })}
          counts={counts}
          tab={ui.tab}
          onTab={(t) => setUi({ tab: t })}
          selectedId={selectedId}
          onSelect={setSelectedId}
          onCollapse={() => setGuideOpen(false)}
          onEdit={() => (sideCollapsed ? collapseSide(false) : firstFieldRef.current?.querySelector("input")?.focus())}
          onReset={() => {
            reset();
            commit({ ...DEFAULT_FILTERS, qualityGrades: [], iconicTaxa: [] });
          }}
          onMorePages={setExtraPages}
          collapseIcon={<ArrowLeftToLine size={16} aria-hidden="true" style={{ transform: "scaleX(-1)" }} />}
          errorIcon={<CircleAlert size={26} aria-hidden="true" />}
          previousLabel={lastGood.current?.label}
        />
      )}
    </div>
  );
}
