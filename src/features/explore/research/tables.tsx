// Research tables: observation records (R08/R10), taxa (R12), identifiers (R14), observers (R15).
import { Fragment, useEffect, useRef, useState } from "react";
import * as DM from "@radix-ui/react-dropdown-menu";
import type { UseQueryResult } from "@tanstack/react-query";
import { ArrowUpDown, Check, ChevronLeft, ChevronRight, Image as ImageIcon, Volume2, X } from "lucide-react";
import type { Observation, Page, SearchFilters } from "../../../api/types";
import { useIdentifiers, useObservers, useSpeciesCounts } from "../../../api/queries";
import { SPECIES_COUNT_NOTE } from "../../../api/adapters";
import { INAT_ORIGIN, filtersKey } from "../../../lib/filters";
import { Skeleton } from "../../../components/Skeleton";
import { Tooltip } from "../../../components/Tooltip";
import { fmtDate, nf, plural, rankLabel, creditText } from "../describe";
import { PAGE } from "../useSearch";
import s from "./tables.module.css";

/* ------------------------------ observations ------------------------------ */

type PageSort = { key: "name"; dir: "asc" | "desc" };
type SortValue = "date-desc" | "date-asc" | `${PageSort["key"]}-${PageSort["dir"]}`;
const SORT_OPTIONS: Array<{ value: SortValue; label: string; pageOnly?: boolean }> = [
  { value: "date-desc", label: "Date observed, newest first" },
  { value: "date-asc", label: "Date observed, oldest first" },
  { value: "name-asc", label: "Scientific name, A to Z", pageOnly: true },
  { value: "name-desc", label: "Scientific name, Z to A", pageOnly: true },
];

/** "Sort by" in the records header. Opens on hover for a mouse, and on click, Enter, Space or ↓ otherwise. */
function SortMenu({ value, label, onChange }: { value: SortValue; label: string; onChange: (v: SortValue) => void }) {
  const [open, setOpen] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const hover = (next: boolean) => (e: { pointerType: string }) => {
    if (e.pointerType !== "mouse") return;
    window.clearTimeout(timer.current);
    if (next) setOpen(true);
    else timer.current = window.setTimeout(() => setOpen(false), 150);
  };
  useEffect(() => () => window.clearTimeout(timer.current), []);
  return (
    <DM.Root open={open} onOpenChange={setOpen} modal={false}>
      <DM.Trigger asChild>
        <button
          type="button"
          className={s.chipBtn}
          aria-label={`Sort by. Current: ${label}`}
          onPointerEnter={hover(true)}
          onPointerLeave={hover(false)}
          onPointerDown={(e) => {
            // Hover already opens it for a mouse; don't let the click toggle it shut again.
            if (e.pointerType === "mouse") e.preventDefault();
          }}
        >
          Sort by <ArrowUpDown size={11} aria-hidden="true" />
        </button>
      </DM.Trigger>
      <DM.Portal>
        <DM.Content className={s.sortMenu} align="end" sideOffset={4} onPointerEnter={hover(true)} onPointerLeave={hover(false)}>
          <DM.RadioGroup value={value} onValueChange={(v) => onChange(v as SortValue)}>
            {SORT_OPTIONS.map((o, i) => (
              <Fragment key={o.value}>
                {i === 2 && (
                  <DM.Label className={s.sortMenuNote}>
                    These sort the records on this page only
                  </DM.Label>
                )}
                <DM.RadioItem value={o.value} className={s.sortMenuItem}>
                  <span className={s.sortCheck} aria-hidden="true">
                    <DM.ItemIndicator>
                      <Check size={12} />
                    </DM.ItemIndicator>
                  </span>
                  {o.label}
                </DM.RadioItem>
              </Fragment>
            ))}
          </DM.RadioGroup>
        </DM.Content>
      </DM.Portal>
    </DM.Root>
  );
}

/** Reorders one page of records. Unidentified records always go last. Ties keep the API's date order. */
export function sortPage(items: Observation[], sort: PageSort | null): Observation[] {
  if (!sort) return items;
  const sign = sort.dir === "asc" ? 1 : -1;
  return items
    .map((o, i) => ({ o, i }))
    .sort((a, b) => {
      const ta = a.o.taxon;
      const tb = b.o.taxon;
      if (!ta || !tb) return ta === tb ? a.i - b.i : ta ? -1 : 1;
      const c = ta.name.localeCompare(tb.name, "en", { sensitivity: "base" });
      return c * sign || a.i - b.i;
    })
    .map((x) => x.o);
}

export function ObservationTable({
  query,
  page,
  perPage,
  maxPage,
  sortAsc,
  onSort,
  onPage,
  selectedId,
  onSelect,
}: {
  query: UseQueryResult<Page<Observation>>;
  page: number;
  perPage: number;
  maxPage: number;
  sortAsc: boolean;
  onSort: () => void;
  onPage: (p: number) => void;
  selectedId?: number;
  onSelect: (id: number) => void;
}) {
  const d = query.data;
  const total = d?.total.value ?? 0;
  const pages = Math.max(1, Math.min(maxPage, Math.ceil(total / perPage)));
  // Date sorts all results through the API (order_by=observed_on). The API has no order_by for taxon
  // name or rank ([OBSERVED] 422, allowed: created_at, geo_score, id, observed_on, random,
  // species_guess, updated_at, votes), so those reorder only the rows on this page, and the UI says so.
  const [pageSort, setPageSort] = useState<PageSort | null>(null);
  const rows = d ? sortPage(d.items, pageSort) : undefined;
  const current: SortValue = pageSort ? `${pageSort.key}-${pageSort.dir}` : sortAsc ? "date-asc" : "date-desc";
  const choose = (v: SortValue) => {
    if (v === "date-asc" || v === "date-desc") {
      setPageSort(null);
      if ((v === "date-asc") !== sortAsc) onSort();
    } else {
      const [key, dir] = v.split("-") as [PageSort["key"], PageSort["dir"]];
      setPageSort({ key, dir });
    }
  };
  const dateAria = pageSort ? "none" : sortAsc ? "ascending" : "descending";
  const colAria = (key: PageSort["key"]) => (pageSort?.key === key ? (pageSort.dir === "asc" ? "ascending" : "descending") : "none");
  const sortLabel = SORT_OPTIONS.find((o) => o.value === current)!.label + (pageSort ? ", within this page only" : "");
  return (
    <section className={s.card} aria-labelledby="records-title">
      <div className={s.cardHead}>
        <h3 id="records-title" className={s.cardTitle}>
          Observation records
        </h3>
        <SortMenu value={current} label={sortLabel} onChange={choose} />
      </div>
      {pageSort && (
        <p className={s.pageSortNote} role="status">
          Sorted by scientific name within this page only ({d?.items.length ?? perPage} records). iNaturalist can only sort all
          results by date.{" "}
          <button type="button" className={s.linkBtn} onClick={() => choose(sortAsc ? "date-asc" : "date-desc")}>
            Back to date order
          </button>
        </p>
      )}
      {query.isError ? (
        <RetryError message="Observation records couldn't be loaded." onRetry={() => void query.refetch()} />
      ) : (
        <div className={s.scroll}>
          <table className={s.table} aria-busy={query.isFetching}>
            <caption className="visually-hidden">
              Observation records, page {page}, sorted by {sortLabel}. Select a row to inspect it.
            </caption>
            <thead>
              <tr>
                <th scope="col">ID</th>
                <th scope="col">Photo</th>
                <th scope="col" aria-sort={colAria("name")}>
                  Scientific name
                </th>
                <th scope="col">Common name</th>
                <th scope="col" aria-sort={dateAria}>
                  Observed
                </th>
                <th scope="col">Location</th>
                <th scope="col">Research grade</th>
                <th scope="col">Observer</th>
                <th scope="col">Metadata</th>
              </tr>
            </thead>
            <tbody>
              {!d
                ? <SkeletonRows cols={9} />
                : (rows ?? []).map((o) => (
                    <tr key={o.id} data-selected={o.id === selectedId} onClick={() => onSelect(o.id)}>
                      <td>
                        <button type="button" className={s.rowBtn} onClick={(e) => {
                            e.stopPropagation(); // the row also selects; don't toggle twice
                            onSelect(o.id);
                          }} aria-pressed={o.id === selectedId} aria-label={`Inspect observation ${o.id}`}>
                          {o.id}
                        </button>
                      </td>
                      <td>
                        <span className={s.photoWrap}>
                          {o.photos[0] ? <img className={`${s.thumb} ${s.thumbObs}`} src={o.photos[0].smallUrl} alt="" loading="lazy" /> : <span className={`${s.thumb} ${s.thumbObs}`} />}
                          {(o.photos.length > 1 || o.soundsCount > 0) && (
                            <span className={s.mediaBadge} aria-hidden="true">
                              {o.photos.length > 1 && (
                                <>
                                  <ImageIcon size={10} /> {o.photos.length}
                                </>
                              )}
                              {o.soundsCount > 0 && (
                                <>
                                  <Volume2 size={10} /> {o.soundsCount}
                                </>
                              )}
                            </span>
                          )}
                          <span className="visually-hidden">
                            {plural(o.photos.length, "photo", "photos")}
                            {o.soundsCount > 0 ? `, ${plural(o.soundsCount, "sound", "sounds")}` : ""}
                          </span>
                        </span>
                      </td>
                      <td>{o.taxon ? <span className={`${s.sci} sci`}>{o.taxon.name}</span> : <span className={s.muted}>Unknown</span>}</td>
                      <td>{o.taxon?.commonName ? <span className={s.commonCol}>{o.taxon.commonName}</span> : <span className={s.muted}>—</span>}</td>
                      <td>{o.observedOn ? fmtDate(o.observedOn) : "—"}</td>
                      <td className={s.loc}>
                        {o.placeGuess ?? "—"}
                        {o.location?.obscured && <span className={s.obscured}>Obscured</span>}
                        {!o.location && <span className={s.obscured}>Private</span>}
                      </td>
                      <td className={s.rgCell}>
                        {/* Steph, 2026-12-21: yes/no Research Grade column. Green check = yes; grey x = no
                            (Needs ID or Casual). The two shapes differ, so status is not carried by colour alone. */}
                        {o.qualityGrade === "research" ? (
                          <>
                            <Check size={16} strokeWidth={2.5} className={s.rgCheck} aria-hidden="true" />
                            <span className="visually-hidden">Yes</span>
                          </>
                        ) : (
                          <>
                            <X size={15} strokeWidth={2.25} className={s.rgNo} aria-hidden="true" />
                            <span className="visually-hidden">No</span>
                          </>
                        )}
                      </td>
                      <td>
                        <a href={`${INAT_ORIGIN}/people/${o.user.login}`} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()}>
                          {o.user.login}
                          <span className="visually-hidden"> (profile on iNaturalist, new tab)</span>
                        </a>
                      </td>
                      <td className={s.meta}>{o.photos[0] ? <>Photo: {creditText(o.photos[0])}</> : <span className={s.muted}>No photo</span>}</td>
                    </tr>
                  ))}
            </tbody>
          </table>
        </div>
      )}
      <footer className={s.footer}>
        <p>
          Page {nf.format(page)} · {perPage} per page · {plural(total, "matching observation", "matching observations")}
          {d?.capped ? " · iNaturalist pages through the first 10,000" : ""}
        </p>
        <nav className={s.pager} aria-label="Observation pages">
          <button type="button" onClick={() => onPage(page - 1)} disabled={page <= 1} aria-label="Previous page">
            <ChevronLeft size={12} aria-hidden="true" />
          </button>
          <span aria-current="page">{page}</span>
          <span className={s.muted}>of {nf.format(pages)}</span>
          <button type="button" onClick={() => onPage(page + 1)} disabled={page >= pages} aria-label="Next page">
            <ChevronRight size={12} aria-hidden="true" />
          </button>
        </nav>
      </footer>
    </section>
  );
}

/* ------------------------------ taxa ------------------------------ */

export function TaxaTable({ filters, total, selectedId, onSelect }: { filters: SearchFilters; total?: number; selectedId?: number; onSelect: (id: number) => void }) {
  const [page, setPage] = useState(1);
  useEffect(() => setPage(1), [filtersKey(filters)]); // eslint-disable-line react-hooks/exhaustive-deps
  const q = useSpeciesCounts(filters, { perPage: PAGE.researchTaxa, page });
  const items = q.data?.items ?? [];
  const t = total ?? q.data?.total.value ?? 0;
  const pages = Math.max(1, Math.ceil(t / PAGE.researchTaxa));
  return (
    <section className={s.card} aria-labelledby="taxa-title">
      <div className={s.cardHead}>
        <h3 id="taxa-title" className={s.cardTitle}>
          Taxonomic aggregation
        </h3>
      </div>
      {q.isError ? (
        <RetryError message="Species counts unavailable." onRetry={() => void q.refetch()} />
      ) : (
        <div className={s.scroll}>
          <table className={`${s.table} ${s.taxaTable}`} aria-busy={q.isFetching}>
            {/* Fixed widths for photo, names, rank and count; Metadata takes the rest (Steph, 2026-12-21). */}
            <colgroup>
              <col className={s.colPhoto} />
              <col className={s.colName} />
              <col className={s.colName} />
              <col className={s.colRank} />
              <col className={s.colCount} />
              <col />
            </colgroup>
            <caption className="visually-hidden">Distinct taxa in the applied dataset, ranked by number of matching observations. {SPECIES_COUNT_NOTE}</caption>
            <thead>
              <tr>
                <th scope="col">Photo</th>
                <th scope="col">Scientific name</th>
                <th scope="col">Common name</th>
                <th scope="col">Rank</th>
                <th scope="col">Observations</th>
                <th scope="col">Metadata</th>
              </tr>
            </thead>
            <tbody>
              {!q.data
                ? <SkeletonRows cols={6} />
                : items.map((c) => (
                    <tr key={c.taxon.id} data-selected={c.taxon.id === selectedId} onClick={() => onSelect(c.taxon.id)}>
                      <td>{c.taxon.photo ? <img className={`${s.thumb} ${s.thumbObs}`} src={c.taxon.photo.smallUrl} alt="" loading="lazy" /> : <span className={`${s.thumb} ${s.thumbObs}`} />}</td>
                      <td>
                        <button type="button" className={s.rowBtnName} onClick={(e) => {
                            e.stopPropagation();
                            onSelect(c.taxon.id);
                          }} aria-pressed={c.taxon.id === selectedId}>
                          <span className={`${s.sci} sci`}>{c.taxon.name}</span>
                        </button>
                      </td>
                      <td>{c.taxon.commonName ? <span className={s.commonCol}>{c.taxon.commonName}</span> : <span className={s.muted}>—</span>}</td>
                      <td className={s.muted}>{rankLabel(c.taxon.rank)}</td>
                      <td>{nf.format(c.observations.value)}</td>
                      <td className={s.meta}>{c.taxon.photo ? <>Photo: {creditText(c.taxon.photo)}</> : <span className={s.muted}>No photo</span>}</td>
                    </tr>
                  ))}
            </tbody>
          </table>
        </div>
      )}
      <footer className={s.footer}>
        <p>
          {plural(t, "distinct taxon", "distinct taxa")} · Showing {nf.format(items.length)} on this page · Counts are records, not abundance ·{" "}
          <Tooltip content={SPECIES_COUNT_NOTE}>
            <span tabIndex={0} className={s.noted}>
              Count semantics
            </span>
          </Tooltip>
        </p>
        <nav className={s.pager} aria-label="Taxa pages">
          <button type="button" onClick={() => setPage(page - 1)} disabled={page <= 1} aria-label="Previous page">
            <ChevronLeft size={12} aria-hidden="true" />
          </button>
          <span aria-current="page">{page}</span>
          <span className={s.muted}>of {nf.format(pages)}</span>
          <button type="button" onClick={() => setPage(page + 1)} disabled={page >= pages} aria-label="Next page">
            <ChevronRight size={12} aria-hidden="true" />
          </button>
        </nav>
      </footer>
    </section>
  );
}

/* ------------------------------ people ------------------------------ */

export function PeopleTable({ which, filters }: { which: "identifiers" | "observers"; filters: SearchFilters }) {
  const obsQ = useObservers(filters, { perPage: PAGE.researchPeople, enabled: which === "observers" });
  const idQ = useIdentifiers(filters, { perPage: PAGE.researchPeople, enabled: which === "identifiers" });
  const q = which === "observers" ? obsQ : idQ;
  const rows =
    which === "observers"
      ? (obsQ.data?.items ?? []).map((u) => ({ user: u.user, value: u.observations.value, extra: u.species.value }))
      : (idQ.data?.items ?? []).map((u) => ({ user: u.user, value: u.identifications.value, extra: undefined as number | undefined }));
  const max = rows.reduce((m, r) => Math.max(m, r.value), 1);
  const total = q.data?.total.value ?? 0;
  return (
    <section className={s.card} aria-labelledby="people-title">
      <div className={s.cardHead}>
        <h3 id="people-title" className={s.cardTitle}>
          {which === "observers" ? "Observers" : "Identifiers"}
        </h3>
      </div>
      {q.isError ? (
        <RetryError message={`Couldn't load ${which}.`} onRetry={() => void q.refetch()} />
      ) : (
        <div className={s.scroll}>
          <table className={`${s.table} ${s.peopleTable}`} aria-busy={q.isFetching}>
            {/* Narrow rank, username and count columns; the relative bar takes the rest (Steph, 2026-12-21). */}
            <colgroup>
              <col className={s.colPlace} />
              <col className={s.colPhoto} />
              <col className={s.colUser} />
              <col className={s.colCount} />
              {which === "observers" && <col className={s.colCount} />}
              <col />
            </colgroup>
            <caption className="visually-hidden">
              {which === "observers" ? "Observers ranked by matching observations" : "Identifiers ranked by identifications on matching observations"}
            </caption>
            <thead>
              <tr>
                <th scope="col">Rank</th>
                <th scope="col">Profile</th>
                <th scope="col">Username</th>
                <th scope="col">{which === "observers" ? "Observations" : "Identifications"}</th>
                {which === "observers" && <th scope="col">Species</th>}
                <th scope="col">Relative {which === "observers" ? "records" : "contributions"}</th>
              </tr>
            </thead>
            <tbody>
              {!q.data
                ? <SkeletonRows cols={which === "observers" ? 6 : 5} />
                : rows.map((r, i) => (
                    <tr key={r.user.id}>
                      <td className={s.muted}>{i + 1}</td>
                      <td>{r.user.iconUrl ? <img className={s.avatar} src={r.user.iconUrl} alt="" loading="lazy" /> : <span className={s.avatar}>{r.user.login.slice(0, 2).toUpperCase()}</span>}</td>
                      <td>
                        <a href={`${INAT_ORIGIN}/people/${r.user.login}`} target="_blank" rel="noopener noreferrer">
                          {r.user.login}
                          <span className="visually-hidden"> (profile on iNaturalist, new tab)</span>
                        </a>
                      </td>
                      <td>{nf.format(r.value)}</td>
                      {which === "observers" && <td>{r.extra !== undefined ? nf.format(r.extra) : "—"}</td>}
                      <td>
                        <span className={s.bar} aria-hidden="true">
                          <span style={{ width: `${(r.value / max) * 100}%` }} />
                        </span>
                      </td>
                    </tr>
                  ))}
            </tbody>
          </table>
        </div>
      )}
      <footer className={s.footer}>
        <p>
          Top {rows.length} of {plural(total, which === "observers" ? "observer" : "identifier", which)} · Current dataset only ·{" "}
          {which === "observers" ? "Ranked by matching records · Observer effort varies" : "Counts do not measure identification accuracy"}
        </p>
      </footer>
    </section>
  );
}

/* ------------------------------ shared table states ------------------------------ */

/** Six placeholder rows while a table loads. */
function SkeletonRows({ cols }: { cols: number }) {
  return (
    <>
      {Array.from({ length: 6 }, (_, i) => (
        <tr key={i}>
          <td colSpan={cols}>
            <Skeleton height={24} />
          </td>
        </tr>
      ))}
    </>
  );
}

/** Inline error with a Retry button, used when a table's request fails. */
function RetryError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <p className={s.error} role="alert">
      {message}{" "}
      <button type="button" onClick={onRetry}>
        Retry
      </button>
    </p>
  );
}
