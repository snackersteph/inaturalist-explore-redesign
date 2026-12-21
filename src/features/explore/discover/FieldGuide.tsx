import { ApiError } from "../../../api/client";
// Field guide panel (frames 06–16): results for the APPLIED search.
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useQueries } from "@tanstack/react-query";
import { BookOpen, ChevronDown, ChevronRight, Image as ImageIcon, MapPin, RotateCw, Volume2 } from "lucide-react";
import type { Observation, SearchFilters } from "../../../api/types";
import { DEFAULT_SORT, observationsQuery, speciesCountsQuery, useObservations, type ResultSort } from "../../../api/queries";
import { SPECIES_COUNT_NOTE } from "../../../api/adapters";
import { INAT_ORIGIN, buildLiveExploreUrl, filtersKey } from "../../../lib/filters";
import { Button } from "../../../components/Button";
import { QualityBadge } from "../../../components/Badge";
import { Menu, MenuRadioGroup, MenuRadioItem } from "../../../components/Menu";
import { Skeleton } from "../../../components/Skeleton";
import { Tabs } from "../../../components/Tabs";
import { Tooltip } from "../../../components/Tooltip";
import { fmtDate, nf, plural, taxonLabel, creditText } from "../describe";
import { PAGE, type useCounts } from "../useSearch";
import type { ResultTab } from "../urlState";
import ui from "../../../components/ui.module.css";
import s from "./FieldGuide.module.css";

type Counts = ReturnType<typeof useCounts>;

const SORTS: Record<string, { label: string; sort: ResultSort }> = {
  "observed_on-desc": { label: "Date observed, newest", sort: { orderBy: "observed_on", order: "desc" } },
  "observed_on-asc": { label: "Date observed, oldest", sort: { orderBy: "observed_on", order: "asc" } },
  "created_at-desc": { label: "Date added, newest", sort: { orderBy: "created_at", order: "desc" } },
};

interface Props {
  id: string;
  filters: SearchFilters;
  title: string;
  placeText: string;
  counts: Counts;
  tab: ResultTab;
  onTab: (t: ResultTab) => void;
  selectedId?: number;
  onSelect: (id: number | undefined) => void;
  onCollapse: () => void;
  onEdit: () => void;
  onReset: () => void;
  onMorePages: (items: Observation[]) => void;
  collapseIcon: ReactNode;
  errorIcon: ReactNode;
  previousLabel?: string;
  /** Kept mounted (list pages, scroll) while field notes for one observation are open. */
  hidden?: boolean;
}

export function FieldGuide(p: Props) {
  const { counts } = p;
  const obsTotal = counts.observations.data?.total;
  const spTotal = counts.species.data?.total;
  const failed = counts.observations.isError;
  const empty = obsTotal?.value === 0 && !counts.observations.isFetching;
  const contributorsTab: ResultTab = p.tab === "identifiers" ? "identifiers" : "observers";
  const tabValue: "observations" | "species" | "contributors" = p.tab === "observations" ? "observations" : p.tab === "species" ? "species" : "contributors";

  return (
    <aside id={p.id} className={s.guide} hidden={p.hidden} aria-label="Field guide: results of the applied search">
      <header className={s.head}>
        <div className={s.eyebrowRow}>
          <BookOpen size={17} className={s.book} aria-hidden="true" />
          <p className={s.eyebrow}>Field guide</p>
          <button type="button" className={`${ui.iconBtn} ${s.collapse}`} onClick={p.onCollapse} aria-label="Collapse field guide" aria-expanded="true" aria-controls={p.id}>
            {p.collapseIcon}
          </button>
        </div>
        <h2 className={s.title}>{p.title}</h2>
        <p className={s.place}>{p.placeText}</p>
        <p className={s.totals} role="status">
          {failed ? (
            <span className={s.failed}>Latest search failed</span>
          ) : obsTotal && spTotal && !counts.observations.isPlaceholderData ? (
            <>
              {plural(obsTotal.value, "observation", "observations")} ·{" "}
              <Tooltip content={SPECIES_COUNT_NOTE}>
                <span className={s.noted} tabIndex={0}>
                  {plural(spTotal.value, "species", "species")}
                </span>
              </Tooltip>
            </>
          ) : (
            <span className={s.finding}>
              <RotateCw size={12} className={s.spin} aria-hidden="true" /> Finding matching observations…
            </span>
          )}
        </p>
      </header>

      <Tabs<"observations" | "species" | "contributors">
        label="Result categories"
        idBase="guide"
        value={tabValue}
        onChange={(v) => p.onTab(v === "contributors" ? contributorsTab : v)}
        tabs={[
          { value: "observations", label: "Observations" },
          { value: "species", label: "Species" },
          {
            value: "contributors",
            label: (
              <>
                Contributors <ChevronDown size={12} aria-hidden="true" />
              </>
            ),
          },
        ]}
      />

      <div id="guide-panel" role="tabpanel" aria-labelledby={`guide-tab-${tabValue}`} className={s.panel}>
        {failed ? (
          <ErrorState icon={p.errorIcon} previousLabel={p.previousLabel} notRecorded={counts.observations.error instanceof ApiError && counts.observations.error.kind === "fixture_missing"} onRetry={() => void counts.observations.refetch()} />
        ) : empty ? (
          <EmptyState onEdit={p.onEdit} onReset={p.onReset} />
        ) : tabValue === "observations" ? (
          <ObservationList {...p} />
        ) : tabValue === "species" ? (
          <SpeciesList filters={p.filters} total={spTotal?.value} />
        ) : (
          <ContributorList filters={p.filters} which={contributorsTab} counts={counts} onWhich={(w) => p.onTab(w)} />
        )}
      </div>
    </aside>
  );
}

/* ------------------------------ observations ------------------------------ */

function ObservationList({ filters, counts, selectedId, onSelect, onMorePages }: Props) {
  const [sortKey, setSortKey] = useState("observed_on-desc");
  const [pages, setPages] = useState(1);
  const sort = SORTS[sortKey]!.sort;
  useEffect(() => setPages(1), [sortKey, filtersKey(filters)]); // eslint-disable-line react-hooks/exhaustive-deps
  const isDefaultSort = sort.orderBy === DEFAULT_SORT.orderBy && sort.order === DEFAULT_SORT.order;
  const sorted = useObservations(filters, { page: 1, perPage: PAGE.discoverObs, sort, enabled: !isDefaultSort });
  const first = isDefaultSort ? counts.observations : sorted;
  const more = useQueries({
    queries: Array.from({ length: pages - 1 }, (_, i) => observationsQuery(filters, { page: i + 2, perPage: PAGE.discoverObs, sort })),
  });
  const extra = useMemo(() => more.flatMap((q) => q.data?.items ?? []), [more]);
  const extraKey = extra.map((o) => o.id).join(",");
  useEffect(() => onMorePages(extra), [extraKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const items = [...(first.data?.items ?? []), ...extra];
  const total = first.data?.total.value ?? 0;
  const loadingMore = more.some((q) => q.isFetching);
  const capped = first.data?.capped;
  const maxLoadable = Math.min(total, 10_000);

  useEffect(() => {
    if (selectedId === undefined) return;
    document.getElementById(`obs-card-${selectedId}`)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [selectedId]);

  return (
    <>
      <div className={s.listHead}>
        <p className={s.section}>{first.isFetching && !first.data ? "Loading observations" : "Observation entries"}</p>
        <Menu
          trigger={
            <button type="button" className={s.sort} aria-label={`Sort observations: ${SORTS[sortKey]!.label}`}>
              Sort <ChevronDown size={13} aria-hidden="true" />
            </button>
          }
        >
          <MenuRadioGroup value={sortKey} onValueChange={setSortKey}>
            {Object.entries(SORTS).map(([k, v]) => (
              <MenuRadioItem key={k} value={k}>
                {v.label}
              </MenuRadioItem>
            ))}
          </MenuRadioGroup>
        </Menu>
      </div>
      {!first.data ? (
        <ul className={s.cards} aria-busy="true">
          {[0, 1].map((i) => (
            <li key={i} className={s.skeletonCard}>
              <Skeleton height={136} />
              <Skeleton height={14} width="48%" />
              <Skeleton height={10} width="35%" />
              <Skeleton height={8} width="68%" />
            </li>
          ))}
        </ul>
      ) : (
        <ul className={s.cards} aria-busy={first.isFetching}>
          {items.map((o) => (
            <ObservationCard key={o.id} obs={o} selected={o.id === selectedId} onSelect={() => onSelect(o.id === selectedId ? undefined : o.id)} />
          ))}
        </ul>
      )}
      <footer className={s.footer}>
        <p>
          Showing {nf.format(items.length)} of {plural(total, "observation", "observations")}
          {capped && items.length >= 10_000 ? " · iNaturalist lists the first 10,000" : ""}
        </p>
        {items.length < maxLoadable ? (
          <Button size="sm" variant="secondary" onClick={() => setPages((n) => n + 1)} aria-disabled={loadingMore}>
            {loadingMore ? "Loading…" : "Load more"}
          </Button>
        ) : capped ? (
          <a className={s.footerLink} href={buildLiveExploreUrl(filters)} target="_blank" rel="noopener noreferrer">
            Open on iNaturalist ↗
          </a>
        ) : null}
      </footer>
    </>
  );
}

function ObservationCard({ obs, selected, onSelect }: { obs: Observation; selected: boolean; onSelect: () => void }) {
  const photo = obs.photos[0];
  const name = taxonLabel(obs.taxon) ?? "Unknown organism";
  return (
    <li id={`obs-card-${obs.id}`} className={s.card} data-selected={selected}>
      <div className={s.photoWrap}>
        {photo ? <img src={photo.mediumUrl} alt={`Photo of ${name}`} className={s.photo} loading="lazy" /> : <div className={s.noPhoto}>No photo</div>}
        <span className={s.photoCount} aria-label={`${obs.photos.length} photos${obs.soundsCount ? `, ${obs.soundsCount} sounds` : ""}`}>
          <ImageIcon size={11} aria-hidden="true" /> {obs.photos.length}
          {obs.soundsCount > 0 && (
            <>
              <Volume2 size={11} aria-hidden="true" /> {obs.soundsCount}
            </>
          )}
        </span>
        {selected && <span className={s.selectedTag}>Selected</span>}
      </div>
      <div className={s.cardBody}>
        <h3 className={s.cardTitle}>
          <button type="button" className={s.cardButton} onClick={onSelect} aria-pressed={selected}>
            {name}
          </button>
        </h3>
        {obs.taxon && obs.taxon.commonName && <p className={`${s.cardSci} sci`}>{obs.taxon.name}</p>}
        <p className={s.cardMeta}>
          <MapPin size={10} aria-hidden="true" />
          {obs.observedOn ? fmtDate(obs.observedOn) : "Date not recorded"}
          {obs.placeGuess ? ` · ${obs.placeGuess}` : ""}
          {obs.location?.obscured ? " · location obscured" : !obs.location ? " · location private" : ""}
        </p>
        <div className={s.cardFoot}>
          <QualityBadge grade={obs.qualityGrade} />
          <span className={s.by}>by {obs.user.login}</span>
          {selected && (
            <a className={s.viewLink} href={obs.uri} target="_blank" rel="noopener noreferrer">
              View observation ↗<span className="visually-hidden"> (opens iNaturalist in a new tab)</span>
            </a>
          )}
        </div>
        {photo && (
          <p className={s.credit}>
            Photo: {creditText(photo)}
          </p>
        )}
      </div>
    </li>
  );
}

/* ------------------------------ species ------------------------------ */

function SpeciesList({ filters, total }: { filters: SearchFilters; total?: number }) {
  const [pages, setPages] = useState(1);
  useEffect(() => setPages(1), [filtersKey(filters)]); // eslint-disable-line react-hooks/exhaustive-deps
  const qs = useQueries({ queries: Array.from({ length: pages }, (_, i) => speciesCountsQuery(filters, { page: i + 1, perPage: PAGE.species })) });
  const items = qs.flatMap((q) => q.data?.items ?? []);
  const loading = qs.some((q) => q.isFetching);
  const error = qs[0]?.isError;
  const t = total ?? qs[0]?.data?.total.value ?? 0;
  return (
    <>
      <div className={s.listHead}>
        <p className={s.section}>Documented species</p>
      </div>
      {error ? (
        <p className={s.inlineError} role="alert">
          Species counts couldn't be loaded. <button type="button" onClick={() => void qs[0]?.refetch()}>Retry</button>
        </p>
      ) : !qs[0]?.data ? (
        <ul className={s.rows} aria-busy="true">
          {[0, 1, 2].map((i) => (
            <li key={i} className={s.row}>
              <Skeleton width={90} height={72} />
              <Skeleton height={14} width="50%" />
            </li>
          ))}
        </ul>
      ) : (
        <ul className={s.rows}>
          {items.map((c) => (
            <li key={c.taxon.id}>
              <a className={s.row} href={`${INAT_ORIGIN}/taxa/${c.taxon.id}`} target="_blank" rel="noopener noreferrer">
                {c.taxon.photo ? <img src={c.taxon.photo.squareUrl} alt="" className={s.rowPhoto} loading="lazy" /> : <span className={s.rowPhoto} />}
                <span className={s.rowText}>
                  <span className={s.rowTitle}>{taxonLabel(c.taxon)}</span>
                  {c.taxon.commonName && <span className={`${s.rowSci} sci`}>{c.taxon.name}</span>}
                  <span className={s.rowCount}>{plural(c.observations.value, "observation", "observations")}</span>
                  {c.taxon.photo && <span className={s.rowCredit}>Photo: {creditText(c.taxon.photo)}</span>}
                </span>
                <ChevronRight size={14} className={s.chev} aria-hidden="true" />
                <span className="visually-hidden"> (opens the taxon page on iNaturalist in a new tab)</span>
              </a>
            </li>
          ))}
        </ul>
      )}
      <p className={s.note}>Observation counts are documented encounters, not population estimates. {SPECIES_COUNT_NOTE}</p>
      <footer className={s.footer}>
        <p>
          Showing {nf.format(items.length)} of {plural(t, "species", "species")}
        </p>
        {items.length < t && (
          <Button size="sm" variant="secondary" onClick={() => setPages((n) => n + 1)} aria-disabled={loading}>
            {loading ? "Loading…" : "Load more"}
          </Button>
        )}
      </footer>
    </>
  );
}

/* ------------------------------ contributors ------------------------------ */

function ContributorList({ filters, which, counts, onWhich }: { filters: SearchFilters; which: "observers" | "identifiers"; counts: Counts; onWhich: (w: "observers" | "identifiers") => void }) {
  const q = which === "observers" ? counts.observers : counts.identifiers;
  const total = q.data?.total.value ?? 0;
  return (
    <>
      <div className={s.listHead}>
        <p className={s.section}>{which === "observers" ? "Top observers" : "Top identifiers"}</p>
        <Menu
          trigger={
            <button type="button" className={s.sort} aria-label={`Show: ${which}`}>
              {which === "observers" ? "Observers" : "Identifiers"} <ChevronDown size={13} aria-hidden="true" />
            </button>
          }
        >
          <MenuRadioGroup value={which} onValueChange={(v) => onWhich(v as "observers" | "identifiers")}>
            <MenuRadioItem value="observers">Observers ({nf.format(counts.observers.data?.total.value ?? 0)})</MenuRadioItem>
            <MenuRadioItem value="identifiers">Identifiers ({nf.format(counts.identifiers.data?.total.value ?? 0)})</MenuRadioItem>
          </MenuRadioGroup>
        </Menu>
      </div>
      {q.isError ? (
        <p className={s.inlineError} role="alert">
          Couldn't load {which}. <button type="button" onClick={() => void q.refetch()}>Retry</button>
        </p>
      ) : !q.data ? (
        <ul className={s.people} aria-busy="true">
          {[0, 1, 2, 3].map((i) => (
            <li key={i}>
              <Skeleton height={36} />
            </li>
          ))}
        </ul>
      ) : (
        <ol className={s.people}>
          {which === "observers"
            ? counts.observers.data?.items.map((u, i) => (
                <Person key={u.user.id} rank={i + 1} login={u.user.login} icon={u.user.iconUrl} detail={`${plural(u.observations.value, "observation", "observations")} · ${plural(u.species.value, "species", "species")}`} />
              ))
            : counts.identifiers.data?.items.map((u, i) => (
                <Person key={u.user.id} rank={i + 1} login={u.user.login} icon={u.user.iconUrl} detail={plural(u.identifications.value, "identification", "identifications")} />
              ))}
        </ol>
      )}
      <p className={s.note}>
        {which === "observers" ? "Ranked by matching observations. Observer effort varies." : "Identifications on matching observations. Counts do not measure identification accuracy."}
      </p>
      <footer className={s.footer}>
        <p>
          Top {nf.format(q.data?.items.length ?? 0)} of {plural(total, which === "observers" ? "observer" : "identifier", which)}
        </p>
        <a className={s.footerLink} href={`${buildLiveExploreUrl(filters)}&view=${which}`} target="_blank" rel="noopener noreferrer">
          All on iNaturalist ↗
        </a>
      </footer>
    </>
  );
}

function Person({ rank, login, icon, detail }: { rank: number; login: string; icon?: string; detail: string }) {
  return (
    <li className={s.person}>
      <span className={s.rank}>{rank}</span>
      {icon ? <img src={icon} alt="" className={s.avatar} loading="lazy" /> : <span className={s.avatar} aria-hidden="true">{login.slice(0, 1).toUpperCase()}</span>}
      <span className={s.personText}>
        <a href={`${INAT_ORIGIN}/people/${login}`} target="_blank" rel="noopener noreferrer" className={s.login}>
          {login}
          <span className="visually-hidden"> (profile on iNaturalist, new tab)</span>
        </a>
        <span className={s.personDetail}>{detail}</span>
      </span>
    </li>
  );
}

/* ------------------------------ states ------------------------------ */

function EmptyState({ onEdit, onReset }: { onEdit: () => void; onReset: () => void }) {
  return (
    <div className={s.state}>
      <span className={s.stateIcon} data-tone="ok">
        <MapPin size={22} aria-hidden="true" />
      </span>
      <h3 className={s.stateTitle}>No observations found</h3>
      <p className={s.stateText}>There are currently no documented observations matching your search criteria. No records does not mean the organism is absent.</p>
      <p className={s.stateText}>Try selecting a broader location, expanding your date range, or removing a filter.</p>
      <div className={s.stateActions}>
        <Button size="sm" variant="primary" onClick={onEdit}>
          Edit search
        </Button>
        <Button size="sm" variant="neutral" onClick={onReset}>
          Reset filters
        </Button>
      </div>
    </div>
  );
}

function ErrorState({ icon, previousLabel, onRetry, notRecorded }: { icon: ReactNode; previousLabel?: string; onRetry: () => void; notRecorded?: boolean }) {
  return (
    <div className={s.state} role="alert">
      <span className={s.stateIcon} data-tone="danger">
        {icon}
      </span>
      <h3 className={s.stateTitleLg}>We couldn't load your observations</h3>
      <p className={s.stateText}>
        {notRecorded
          ? "This search has no recorded data. Recorded mode covers only the example searches; try live data from the banner above."
          : "Something went wrong while retrieving biodiversity data. Please try again."}
      </p>
      {previousLabel && <p className={s.stateSmall}>The map is showing previous results from your {previousLabel} search.</p>}
      <div className={s.stateActions}>
        <Button size="sm" variant="primary" onClick={onRetry}>
          <RotateCw size={15} aria-hidden="true" /> Retry
        </Button>
      </div>
    </div>
  );
}
