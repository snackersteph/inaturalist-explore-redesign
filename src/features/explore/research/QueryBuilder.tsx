// Research query builder (frames R02–R06, RS3, RS4): accordion of draft criteria.
import { useId, useState, type ReactNode } from "react";
import { ChevronDown, ChevronLeft, Crosshair } from "lucide-react";
import type { Place, QualityGrade, SearchFilters, Taxon } from "../../../api/types";
import { Checkbox } from "../../../components/Checkbox";
import { CountBadge } from "../../../components/Badge";
import { useTaxon } from "../../../api/queries";
import { Segmented } from "../../../components/Segmented";
import { Button } from "../../../components/Button";
import { Notice } from "../../../components/Notice";
import { DatePane, PlaceField, TaxonField } from "../fields";
import { ICONIC_TAXA, LICENSES, RANKS, dateLabelLong, licenseName, placeLabel, rankLabel, taxonLabel } from "../describe";
import { WorkspaceSwitch } from "../shared";
import type { Workspace } from "../urlState";
import ui from "../../../components/ui.module.css";
import s from "./QueryBuilder.module.css";

interface Props {
  draft: SearchFilters;
  patch: (p: Partial<SearchFilters>) => void;
  dirty: boolean;
  resetNotice: boolean;
  names: { taxon: Taxon | null; place: Place | null };
  committed: SearchFilters;
  onRun: () => void;
  onReset: () => void;
  onWorkspace: (w: Workspace) => void;
  onCollapse: () => void;
  onUseViewport: () => void;
  running: boolean;
}

export function QueryBuilder(p: Props) {
  const { draft, patch } = p;
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const toggle = (k: string) => setOpen((o) => ({ ...o, [k]: !o[k] }));
  const draftTaxon = useTaxon(draft.taxonId).data; // primed on select (QA-04)
  const taxonSel = draftTaxon ?? (draft.taxonId === p.committed.taxonId ? p.names.taxon : undefined);

  const grades = draft.qualityGrades;
  // Casual records are not "verifiable", so asking for them must also drop verifiable=true,
  // or the API returns nothing. [OBSERVED] in QA (docs/qa-report.md QA-02).
  const setGrade = (g: QualityGrade, on: boolean) => {
    const next = on ? [...grades, g] : grades.filter((x) => x !== g);
    patch({ qualityGrades: next, verifiable: !next.includes("casual") });
  };

  const sections: Array<{ key: string; title: string; summary: string; count: number; body: ReactNode }> = [
    {
      key: "taxonomy",
      title: "Taxonomy",
      summary: [draft.taxonId !== undefined ? (taxonLabel(taxonSel) ?? `Taxon ${draft.taxonId}`) : null, draft.iconicTaxa.join(", ") || null, draft.hrank ? `≤ ${draft.hrank}` : null, draft.lrank ? `≥ ${draft.lrank}` : null].filter(Boolean).join(" · ") || "All taxa",
      count: (draft.taxonId !== undefined ? 1 : 0) + (draft.iconicTaxa.length ? 1 : 0) + (draft.hrank ? 1 : 0) + (draft.lrank ? 1 : 0),
      body: (
        <>
          <TaxonField draft={draft} patch={patch} selected={taxonSel} label="Taxon" placeholder="Search scientific or common name" compact />
          <SelectField
            label="Iconic taxonomic category"
            value={draft.iconicTaxa[0] ?? ""}
            onChange={(v) => patch({ iconicTaxa: v ? [v] : [] })}
            options={[{ value: "", label: "Any" }, ...ICONIC_TAXA.map((i) => ({ value: i, label: i }))]}
          />
          <SelectField label="Highest rank" value={draft.hrank ?? ""} onChange={(v) => patch({ hrank: v || undefined })} options={[{ value: "", label: "Any" }, ...RANKS.map((r) => ({ value: r, label: rankLabel(r) }))]} />
          <SelectField label="Lowest rank" value={draft.lrank ?? ""} onChange={(v) => patch({ lrank: v || undefined })} options={[{ value: "", label: "Any" }, ...RANKS.map((r) => ({ value: r, label: rankLabel(r) }))]} />
          <p className={s.help}>Include or exclude taxa. Rank filters constrain identification resolution.</p>
        </>
      ),
    },
    {
      key: "geography",
      title: "Geography",
      summary: draft.placeId !== undefined || draft.bounds || draft.circle ? placeLabel(draft, { place: draft.placeId === p.committed.placeId ? p.names.place : undefined, longPlace: true }) : "Worldwide",
      count: draft.placeId !== undefined || draft.bounds || draft.circle ? 1 : 0,
      body: (
        <>
          <PlaceField
            draft={draft}
            patch={patch}
            committedPlace={p.names.place}
            label="Place"
            placeholder="Search location or iNaturalist Place"
            compact
            helper={draft.placeId !== undefined ? "iNaturalist Place · administrative boundary" : draft.bounds ? "Map viewport (rectangle)" : undefined}
          />
          <button type="button" className={s.toolLink} onClick={p.onUseViewport}>
            <Crosshair size={12} aria-hidden="true" /> Use current map viewport
          </button>
          {(draft.placeId !== undefined || draft.bounds) && (
            <button type="button" className={s.toolLink} onClick={() => patch({ placeId: undefined, bounds: undefined, circle: undefined })}>
              Clear geographic boundary
            </button>
          )}
        </>
      ),
    },
    {
      key: "date",
      title: "Date observed",
      summary: draft.date.kind === "any" ? "Any time" : dateLabelLong(draft.date),
      count: draft.date.kind === "any" ? 0 : 1,
      body: (
        <div className={s.datePane}>
          <DatePane value={draft.date} onChange={(d) => patch({ date: d })} />
        </div>
      ),
    },
    {
      key: "quality",
      title: "Data quality",
      summary: grades.length ? grades.map((g) => ({ research: "Research Grade", needs_id: "Needs ID", casual: "Casual" })[g]).join(", ") : draft.verifiable ? "Verifiable" : "All quality grades",
      count: grades.length ? 1 : 0,
      body: (
        <>
          <Checkbox checked={grades.includes("research")} onChange={(c) => setGrade("research", c)}>
            Research Grade
          </Checkbox>
          <p className={s.help}>Meets data-quality criteria and has a community ID at species level or lower. Not a confidence score.</p>
          <div className={s.row}>
            <Checkbox checked={grades.includes("needs_id")} onChange={(c) => setGrade("needs_id", c)}>
              Needs ID
            </Checkbox>
            <Checkbox checked={grades.includes("casual")} onChange={(c) => setGrade("casual", c)}>
              Casual
            </Checkbox>
          </div>
          <p className={s.help}>With no grade selected, the default “verifiable” set applies: Research Grade and Needs ID.</p>
        </>
      ),
    },
    {
      key: "bio",
      title: "Biological characteristics",
      summary: [draft.captive === undefined ? "Any origin" : draft.captive ? "Captive or cultivated" : "Wild", draft.native ? "Native" : null, draft.introduced ? "Introduced" : null, draft.threatened ? "Threatened" : null].filter(Boolean).join(" · "),
      count: (draft.captive !== undefined ? 1 : 0) + (draft.native ? 1 : 0) + (draft.introduced ? 1 : 0) + (draft.threatened ? 1 : 0),
      body: (
        <>
          <Segmented<"any" | "wild" | "captive">
            legend="Organism status"
            hideLegend={false}
            value={draft.captive === undefined ? "any" : draft.captive ? "captive" : "wild"}
            onChange={(v) => patch({ captive: v === "any" ? undefined : v === "captive" })}
            className={s.segment}
            options={[
              { value: "any", label: "Any" },
              { value: "wild", label: "Wild" },
              { value: "captive", label: "Captive or cultivated" },
            ]}
          />
          <div className={s.row}>
            <Checkbox checked={!!draft.native} onChange={(c) => patch({ native: c || undefined })}>
              Native
            </Checkbox>
            <Checkbox checked={!!draft.introduced} onChange={(c) => patch({ introduced: c || undefined })}>
              Introduced
            </Checkbox>
            <Checkbox checked={!!draft.threatened} onChange={(c) => patch({ threatened: c || undefined })}>
              Threatened
            </Checkbox>
          </div>
        </>
      ),
    },
    {
      key: "media",
      title: "Evidence and media",
      summary: [draft.photos ? "Photographs required" : null, draft.sounds ? "Sounds required" : null].filter(Boolean).join(" · ") || "Any evidence",
      count: (draft.photos ? 1 : 0) + (draft.sounds ? 1 : 0),
      body: (
        <div className={s.row}>
          <Checkbox checked={!!draft.photos} onChange={(c) => patch({ photos: c || undefined })}>
            Has photographs
          </Checkbox>
          <Checkbox checked={!!draft.sounds} onChange={(c) => patch({ sounds: c || undefined })}>
            Has sounds
          </Checkbox>
        </div>
      ),
    },
    {
      key: "license",
      title: "Licensing",
      summary: [draft.license ? `Observation ${licenseName(draft.license)}` : null, draft.photoLicense ? `Photo ${licenseName(draft.photoLicense)}` : null].filter(Boolean).join(" · ") || "Any license",
      count: (draft.license ? 1 : 0) + (draft.photoLicense ? 1 : 0),
      body: (
        <>
          <SelectField label="Observation license" value={draft.license ?? ""} onChange={(v) => patch({ license: v || undefined })} options={[{ value: "", label: "Any" }, ...LICENSES]} />
          <SelectField label="Photo license" value={draft.photoLicense ?? ""} onChange={(v) => patch({ photoLicense: v || undefined })} options={[{ value: "", label: "Any" }, ...LICENSES]} />
        </>
      ),
    },
    {
      key: "community",
      title: "Community and projects",
      summary: [draft.userId ? `Observer ${draft.userId}` : null, draft.projectId ? `Project ${draft.projectId}` : null].filter(Boolean).join(" · ") || "Any contributor",
      count: (draft.userId ? 1 : 0) + (draft.projectId ? 1 : 0),
      body: (
        <>
          <TextField label="Observer (username or ID)" value={draft.userId ?? ""} onChange={(v) => patch({ userId: v || undefined })} />
          <TextField label="Project (slug or ID)" value={draft.projectId ?? ""} onChange={(v) => patch({ projectId: v || undefined })} />
        </>
      ),
    },
    {
      key: "more",
      title: "Additional criteria",
      summary: draft.q ? `“${draft.q}”` : "", // blank when unset (Steph, 2026-12-21)
      count: draft.q ? 1 : 0,
      body: <TextField label="Description or tags contain" value={draft.q ?? ""} onChange={(v) => patch({ q: v || undefined })} />,
    },
  ];

  return (
    <aside className={s.sidebar} aria-label="Dataset criteria">
      <div className={s.top}>
        <div className={s.titleRow}>
          <h1 className={s.title}>Explore</h1>
          <button type="button" className={`${ui.iconBtn} ${s.collapse}`} onClick={p.onCollapse} aria-label="Collapse query builder">
            <ChevronLeft size={14} aria-hidden="true" />
          </button>
        </div>
        <WorkspaceSwitch value="research" onChange={p.onWorkspace} />
        <h2 className={s.criteria}>Dataset criteria</h2>
        <p className={s.criteriaSub}>Changes apply only when you run a query.</p>
      </div>
      <form
        className={s.form}
        onSubmit={(e) => {
          e.preventDefault();
          p.onRun();
        }}
      >
        <div className={s.scroll}>
          {sections.map((sec) => (
            <Section key={sec.key} title={sec.title} summary={sec.summary} count={sec.count} open={!!open[sec.key]} onToggle={() => toggle(sec.key)}>
              {sec.body}
            </Section>
          ))}
        </div>
        <div className={s.bottom}>
          {p.resetNotice ? (
            <Notice tone="info">Defaults restored. Previous results stay applied until you run the query.</Notice>
          ) : p.dirty ? (
            <Notice tone="warning">You have unapplied query changes.</Notice>
          ) : null}
          <div className={s.actions}>
            <Button variant="neutral" size="sm" onClick={p.onReset} style={{ width: 58 }}>
              Reset
            </Button>
            <Button type="submit" variant="primary" size="sm" block aria-disabled={p.running}>
              {p.running ? "Running query…" : "Run query"}
            </Button>
          </div>
        </div>
      </form>
    </aside>
  );
}

function Section({ title, summary, count, open, onToggle, children }: { title: string; summary: string; count: number; open: boolean; onToggle: () => void; children: ReactNode }) {
  const id = useId();
  return (
    <section className={s.section}>
      <h3 className={s.sectionHead}>
        <button type="button" className={s.sectionButton} aria-expanded={open} aria-controls={id} onClick={onToggle}>
          <span className={s.sectionText}>
            <span className={s.sectionTitle}>{title}</span>
            {!open && summary && <span className={s.sectionSummary}>{summary}</span>}
          </span>
          {count > 0 && <CountBadge label={`${count} criteria set`}>{count}</CountBadge>}
          <ChevronDown size={13} className={s.chev} data-open={open} aria-hidden="true" />
        </button>
      </h3>
      <div id={id} className={s.sectionBody} hidden={!open}>
        {children}
      </div>
    </section>
  );
}

function SelectField({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: Array<{ value: string; label: string }> }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className={s.smallLabel}>
        {label}
      </label>
      <div className={`${ui.field} ${s.compactField}`}>
        <select id={id} value={value} onChange={(e) => onChange(e.target.value)}>
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}

function TextField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className={s.smallLabel}>
        {label}
      </label>
      <div className={`${ui.field} ${s.compactField}`}>
        <input id={id} value={value} onChange={(e) => onChange(e.target.value.trim() ? e.target.value : "")} />
      </div>
    </div>
  );
}
