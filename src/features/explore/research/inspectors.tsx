// Right-hand inspectors: observation record (R11) and taxon (R13).
import { createContext, useContext, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { X } from "lucide-react";
import type { Observation, SearchFilters } from "../../../api/types";
import { useSpeciesCounts, useTaxon } from "../../../api/queries";
import { SPECIES_COUNT_NOTE } from "../../../api/adapters";
import { INAT_ORIGIN, buildLiveExploreUrl } from "../../../lib/filters";
import { LinkButton } from "../../../components/Button";
import { QualityBadge, qualityLabel } from "../../../components/Badge";
import { fmtDate, nf, plural, rankLabel, taxonLabel, creditText } from "../describe";
import { PAGE } from "../useSearch";
import s from "./inspectors.module.css";

/* Draggable inspector width (Steph, 2026-12-21; not in mocks, derived). The mock width is the minimum. */
const PANEL_MIN = 334;
const PANEL_KEY = "inspector-width";
const panelMax = () => Math.max(PANEL_MIN, Math.min(900, Math.round(window.innerWidth * 0.6)));
const clampWidth = (w: number) => Math.min(panelMax(), Math.max(PANEL_MIN, w));
const PanelWidth = createContext(PANEL_MIN);

/** Inspector photo: grows with the panel (fixed aspect ratio) and loads the large size once the panel is wide. */
function InspectorPhoto({ photo, alt }: { photo: { mediumUrl: string; largeUrl: string }; alt: string }) {
  const w = useContext(PanelWidth);
  return <img className={s.photo} src={photo.mediumUrl} srcSet={`${photo.mediumUrl} 500w, ${photo.largeUrl} 1024w`} sizes={`${Math.round(w - 32)}px`} alt={alt} />;
}

function usePanelWidth(): [number, (w: number | ((prev: number) => number)) => void] {
  const [w, setW] = useState(() => clampWidth(Number(sessionStorage.getItem(PANEL_KEY)) || PANEL_MIN));
  useEffect(() => {
    const onResize = () => setW((x) => clampWidth(x));
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);
  const set = (next: number | ((prev: number) => number)) =>
    setW((prev) => {
      const c = clampWidth(typeof next === "function" ? next(prev) : next);
      sessionStorage.setItem(PANEL_KEY, String(c));
      return c;
    });
  return [w, set];
}

function Shell({ eyebrow, title, sub, onClose, children, actions }: { eyebrow: string; title: ReactNode; sub?: ReactNode; onClose: () => void; children: ReactNode; actions: ReactNode }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  // Remember what opened the inspector and give focus back to it on close (QA-06).
  // Declared before the focus effect below so it captures the opener, not the close button.
  useEffect(() => {
    const opener = document.activeElement;
    return () => {
      if (opener instanceof HTMLElement && opener !== document.body && opener.isConnected) opener.focus();
    };
  }, []);
  useEffect(() => closeRef.current?.focus(), [eyebrow]);
  const [width, setWidth] = usePanelWidth();
  const startDrag = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    const x0 = e.clientX;
    const w0 = width;
    const el = e.currentTarget;
    el.setPointerCapture(e.pointerId);
    const move = (ev: PointerEvent) => setWidth(w0 + (x0 - ev.clientX));
    const up = () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      document.body.style.removeProperty("cursor");
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    document.body.style.cursor = "col-resize";
  };
  return (
    <aside className={s.panel} data-inspector="" style={{ width }} aria-label={`${eyebrow} inspector`} onKeyDown={(e) => e.key === "Escape" && onClose()}>
      <div
        className={s.resizer}
        role="separator"
        aria-orientation="vertical"
        aria-label="Resize inspector"
        aria-valuemin={PANEL_MIN}
        aria-valuemax={panelMax()}
        aria-valuenow={Math.round(width)}
        tabIndex={0}
        title="Drag to resize. Arrow keys also work."
        onPointerDown={startDrag}
        onDoubleClick={() => setWidth(PANEL_MIN)}
        onKeyDown={(e) => {
          const step = e.shiftKey ? 64 : 16;
          if (e.key === "ArrowLeft") setWidth((w) => w + step);
          else if (e.key === "ArrowRight") setWidth((w) => w - step);
          else if (e.key === "Home") setWidth(PANEL_MIN);
          else if (e.key === "End") setWidth(panelMax());
          else return;
          e.preventDefault();
        }}
      />
      <header className={s.head}>
        <div className={s.headRow}>
          <p className={s.eyebrow}>{eyebrow}</p>
          <button ref={closeRef} type="button" className={s.close} onClick={onClose} aria-label="Close inspector">
            <X size={14} aria-hidden="true" />
          </button>
        </div>
        <h3 className={s.title}>{title}</h3>
        {sub}
      </header>
      <div className={s.body}>
        <PanelWidth.Provider value={width}>{children}</PanelWidth.Provider>
      </div>
      <footer className={s.actions}>{actions}</footer>
    </aside>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={s.group}>
      <h4 className={s.groupTitle}>{title}</h4>
      <dl className={s.dl}>{children}</dl>
    </section>
  );
}

function Item({ k, children }: { k: string; children: ReactNode }) {
  return (
    <div className={s.item}>
      <dt>{k}</dt>
      <dd>{children}</dd>
    </div>
  );
}

export function ObservationInspector({ obs, onClose }: { obs: Observation; onClose: () => void }) {
  const photo = obs.photos[0];
  const community = obs.communityTaxonId;
  const geo = obs.geoprivacy ?? "open";
  const taxonGeo = obs.taxonGeoprivacy;
  return (
    <Shell
      eyebrow={`Observation · ${obs.id}`}
      title={obs.taxon ? <span className="sci">{obs.taxon.name}</span> : "Unknown organism"}
      sub={
        <>
          {obs.taxon?.commonName && <p className={s.sub}>{taxonLabel(obs.taxon)}</p>}
          <QualityBadge grade={obs.qualityGrade} />
        </>
      }
      onClose={onClose}
      actions={
        <>
          <LinkButton href={obs.uri} external size="sm">
            Original record
          </LinkButton>
          {obs.taxon && (
            <LinkButton href={`${INAT_ORIGIN}/taxa/${obs.taxon.id}`} external size="sm">
              Taxon page
            </LinkButton>
          )}
        </>
      }
    >
      <section className={s.group}>
        <h4 className={s.groupTitle}>Evidence</h4>
        {photo ? (
          <figure>
            <InspectorPhoto photo={photo} alt={`Photo of ${taxonLabel(obs.taxon) ?? "the observed organism"}`} />
            <figcaption className={s.credit}>
              {creditText(photo)}
            </figcaption>
          </figure>
        ) : (
          <p className={s.muted}>No photo</p>
        )}
        <p className={s.muted}>
          {plural(obs.photos.length, "photograph", "photographs")} · {obs.soundsCount ? plural(obs.soundsCount, "audio recording", "audio recordings") : "No audio recordings"}
        </p>
      </section>
      <Group title="Taxonomy">
        <Item k="Observation taxon">{obs.taxon ? <span className="sci">{obs.taxon.name}</span> : "—"}</Item>
        <Item k="Community taxon">
          {community === undefined ? "None yet" : community === obs.taxon?.id ? <span className="sci">{obs.taxon?.name}</span> : `Different taxon (ID ${community}); see original record`}
        </Item>
        <Item k="Rank">{obs.taxon ? rankLabel(obs.taxon.rank) : "—"}</Item>
      </Group>
      <Group title="Time and location">
        <Item k="Date observed">{obs.timeObservedAt ? new Date(obs.timeObservedAt).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" }) : obs.observedOn ? fmtDate(obs.observedOn) : "Not recorded"}</Item>
        <Item k="Date submitted">{fmtDate(obs.createdAt)}</Item>
        <Item k="Place">{obs.placeGuess ?? "—"}</Item>
        <Item k="Public coordinates">
          {!obs.location ? "Private: not shown" : obs.location.obscured ? "Location obscured" : `${obs.location.lat.toFixed(4)}, ${obs.location.lng.toFixed(4)}`}
        </Item>
        <Item k="Public accuracy">{obs.location?.publicAccuracyM ? `±${nf.format(Math.round(obs.location.publicAccuracyM))} m` : "Not available"}</Item>
        <Item k="Geoprivacy">
          {geo === "open" && taxonGeo !== "obscured" ? "Open" : taxonGeo === "obscured" ? "Obscured because of the taxon; exact coordinates not shown" : `${geo[0]!.toUpperCase()}${geo.slice(1)}; exact coordinates not shown`}
        </Item>
      </Group>
      <Group title="Quality and community">
        <Item k="Quality grade">{qualityLabel(obs.qualityGrade)} (data-quality category, not a confidence score)</Item>
        <Item k="Observer">{obs.user.login}</Item>
        <Item k="Identifications">{plural(obs.identificationsCount, "identification", "identifications")}</Item>
        <Item k="Observation license">{obs.observationLicenseLabel}</Item>
      </Group>
    </Shell>
  );
}

export function TaxonInspector({ filters, taxonId, onClose }: { filters: SearchFilters; taxonId: number; onClose: () => void }) {
  const counts = useSpeciesCounts(filters, { perPage: PAGE.researchTaxa });
  const fromList = counts.data?.items.find((c) => c.taxon.id === taxonId);
  const t = useTaxon(fromList ? undefined : taxonId);
  const taxon = fromList?.taxon ?? t.data ?? undefined;
  const photo = taxon?.photo;
  return (
    <Shell
      eyebrow={`Taxon · ${taxonId}`}
      title={taxon ? <span className="sci">{taxon.name}</span> : "Loading…"}
      sub={taxon?.commonName ? <p className={s.sub}>{taxonLabel(taxon)}</p> : undefined}
      onClose={onClose}
      actions={
        <>
          <LinkButton href={`${INAT_ORIGIN}/taxa/${taxonId}`} external size="sm">
            Taxon page
          </LinkButton>
          <LinkButton href={buildLiveExploreUrl({ ...filters, taxonId })} external size="sm">
            These records
          </LinkButton>
        </>
      }
    >
      {photo && (
        <section className={s.group}>
          <h4 className={s.groupTitle}>Representative media</h4>
          <figure>
            <InspectorPhoto photo={photo} alt={`Photo of ${taxonLabel(taxon)}`} />
            <figcaption className={s.credit}>
              {creditText(photo)}
            </figcaption>
          </figure>
        </section>
      )}
      <Group title="In this dataset">
        <Item k="Matching records">{fromList ? plural(fromList.observations.value, "observation", "observations") : "—"}</Item>
        <Item k="Count meaning">Records in the applied query, not abundance. {SPECIES_COUNT_NOTE}</Item>
      </Group>
      <Group title="Names">
        <Item k="Scientific name">{taxon ? <span className="sci">{taxon.name}</span> : "—"}</Item>
        <Item k="Common name">{taxon?.commonName ?? "—"}</Item>
        <Item k="Rank">{taxon ? rankLabel(taxon.rank) : "—"}</Item>
        <Item k="Iconic group">{taxon?.iconicTaxonName ?? "—"}</Item>
      </Group>
    </Shell>
  );
}
