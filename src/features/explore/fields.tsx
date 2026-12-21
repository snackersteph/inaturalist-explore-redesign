// Filter fields shared by the Discover sidebar and the Research query builder.
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { CalendarDays, ChevronDown, MapPin, Search } from "lucide-react";
import type { DateFilter, Place, SearchFilters, Taxon } from "../../api/types";
import { usePlaceAutocomplete, useTaxon, useTaxonAutocomplete } from "../../api/queries";
import { Combobox } from "../../components/Combobox";
import { Popover, PopoverClose } from "../../components/Popover";
import { Segmented } from "../../components/Segmented";
import { Checkbox } from "../../components/Checkbox";
import { Button } from "../../components/Button";
import ui from "../../components/ui.module.css";
import { MONTHS_SHORT, creditText, dateLabel, rankLabel, taxonLabel } from "./describe";
import s from "./fields.module.css";

type Patch = (p: Partial<SearchFilters>) => void;

/* ------------------------------ taxon ------------------------------ */

export function TaxonField({
  draft,
  patch,
  selected,
  label = "What are you looking for?",
  placeholder = "Search species or organism groups",
  compact,
}: {
  draft: SearchFilters;
  patch: Patch;
  selected: Taxon | null | undefined;
  label?: string;
  placeholder?: string;
  compact?: boolean;
}) {
  const qc = useQueryClient();
  // A just-picked taxon is primed into the ["taxon", id] cache on select, so the draft
  // shows its name before Search is pressed (QA-04). No extra request is made.
  const cached = useTaxon(draft.taxonId).data;
  selected = selected ?? cached;
  return (
    <Combobox<Taxon>
      label={label}
      hideLabel={compact}
      placeholder={placeholder}
      icon={<Search size={compact ? 13 : 16} aria-hidden="true" />}
      selectedText={draft.taxonId !== undefined ? (taxonLabel(selected) ?? `Taxon ${draft.taxonId}`) : undefined}
      useSource={(q) => {
        const r = useTaxonAutocomplete(q);
        return { items: r.data, isFetching: r.isFetching, isError: r.isError, minChars: 2 };
      }}
      getKey={(t) => t.id}
      getText={(t) => `${taxonLabel(t)}, ${t.name}, ${t.rank}`}
      renderOption={(t) => (
        <>
          {t.photo ? <img className={s.optPhoto} src={t.photo.squareUrl} alt="" width={36} height={36} /> : <span className={s.optPhoto} />}
          <span className={s.optText}>
            <span className={s.optName}>{taxonLabel(t)}</span>
            <span className={s.optSub}>
              {t.commonName && <span className="sci">{t.name}</span>}
              {t.commonName && " · "}
              {rankLabel(t.rank)}
            </span>
            {t.photo && <span className={s.optCredit}>Photo: {creditText(t.photo)}</span>}
          </span>
        </>
      )}
      onSelect={(t) => {
        qc.setQueryData(["taxon", t.id], t);
        patch({ taxonId: t.id });
      }}
      onClear={() => patch({ taxonId: undefined })}
      emptyText="No matching taxa"
    />
  );
}

/* ------------------------------ place ------------------------------ */

export function PlaceField({
  draft,
  patch,
  committedPlace,
  label = "Where?",
  placeholder = "Anywhere in the world",
  compact,
  helper,
}: {
  draft: SearchFilters;
  patch: Patch;
  committedPlace: Place | null | undefined;
  label?: string;
  placeholder?: string;
  compact?: boolean;
  helper?: React.ReactNode;
}) {
  const [picked, setPicked] = useState<Place | null>(null);
  const name =
    draft.bounds !== undefined
      ? "Current map area"
      : draft.circle
        ? `Within ${draft.circle.radius} km`
        : draft.placeId === undefined
          ? undefined
          : picked?.id === draft.placeId
            ? picked.name
            : committedPlace?.id === draft.placeId
              ? committedPlace.name
              : `Place ${draft.placeId}`;
  return (
    <Combobox<Place>
      label={label}
      hideLabel={compact}
      placeholder={placeholder}
      icon={<MapPin size={compact ? 13 : 16} aria-hidden="true" />}
      selectedText={name}
      helper={helper}
      useSource={(q) => {
        const r = usePlaceAutocomplete(q);
        return { items: r.data, isFetching: r.isFetching, isError: r.isError, minChars: 3 };
      }}
      getKey={(p) => p.id}
      getText={(p) => p.displayName}
      renderOption={(p) => (
        <>
          <MapPin size={15} className={s.optIcon} aria-hidden="true" />
          <span className={s.optText}>
            <span className={s.optName}>{p.name}</span>
            <span className={s.optSub}>{p.displayName}</span>
          </span>
        </>
      )}
      onSelect={(p) => {
        setPicked(p);
        patch({ placeId: p.id, bounds: undefined, circle: undefined });
      }}
      onClear={() => patch({ placeId: undefined, bounds: undefined, circle: undefined })}
      emptyText="No matching iNaturalist Places"
    />
  );
}

/* ------------------------------ date ------------------------------ */

type DateMode = DateFilter["kind"];

export function DateField({ value, onChange, label = "When?", compact }: { value: DateFilter; onChange: (d: DateFilter) => void; label?: string; compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const labelId = `date-label-${compact ? "c" : "d"}`;
  return (
    <div>
      <span id={labelId} className={compact ? "visually-hidden" : ui.fieldLabel}>
        {label}
      </span>
      <Popover
        label="Date observed"
        open={open}
        onOpenChange={setOpen}
        width={300}
        trigger={
          <button type="button" className={ui.fieldButton} data-empty={value.kind === "any"} aria-labelledby={`${labelId} ${labelId}-v`} aria-haspopup="dialog">
            <CalendarDays size={compact ? 13 : 16} aria-hidden="true" />
            <span id={`${labelId}-v`} className={ui.fieldButtonText}>
              {dateLabel(value)}
            </span>
            <ChevronDown size={14} aria-hidden="true" />
          </button>
        }
      >
        <DatePane value={value} onChange={onChange} onDone={() => setOpen(false)} inPopover />
      </Popover>
    </div>
  );
}

export function DatePane({ value, onChange, onDone, inPopover }: { value: DateFilter; onChange: (d: DateFilter) => void; onDone?: () => void; inPopover?: boolean }) {
  const [mode, setMode] = useState<DateMode>(value.kind);
  const set = (m: DateMode) => {
    setMode(m);
    if (m === "any") onChange({ kind: "any" });
    if (m === "months" && value.kind !== "months") onChange({ kind: "months", months: [] });
    if (m === "range" && value.kind !== "range") onChange({ kind: "range" });
    if (m === "on" && value.kind !== "on") onChange({ kind: "any" });
  };
  const months = value.kind === "months" ? value.months : [];
  return (
    <div className={s.datePane}>
      <div className={s.paneHead}>
        {inPopover && <h2 className={s.paneTitle}>Date observed</h2>}
        {inPopover && (
          <PopoverClose className={s.paneClose} aria-label="Close date observed">
            ×
          </PopoverClose>
        )}
      </div>
      <Segmented<DateMode>
        legend="Date selection mode"
        value={mode}
        onChange={set}
        className={s.dateModes}
        options={[
          { value: "any", label: "Any time" },
          { value: "on", label: "Specific date" },
          { value: "range", label: "Date range" },
          { value: "months", label: "Months" },
        ]}
      />
      {mode === "months" && (
        <fieldset className={s.monthSet}>
          <legend className={s.paneLabel}>Select months of the year</legend>
          <div className={s.monthGrid}>
            {MONTHS_SHORT.map((m, i) => {
              const n = i + 1;
              const on = months.includes(n);
              return (
                <label key={m} className={s.month} data-on={on}>
                  <input
                    type="checkbox"
                    checked={on}
                    onChange={() =>
                      onChange({ kind: "months", months: on ? months.filter((x) => x !== n) : [...months, n].sort((a, b) => a - b) })
                    }
                  />
                  <span>{m}</span>
                </label>
              );
            })}
          </div>
        </fieldset>
      )}
      {mode === "on" && (
        <label className={s.dateInput}>
          <span className={s.paneLabel}>Date</span>
          <input type="date" value={value.kind === "on" ? value.on : ""} onChange={(e) => onChange(e.target.value ? { kind: "on", on: e.target.value } : { kind: "any" })} />
        </label>
      )}
      {mode === "range" && (
        <div className={s.rangeRow}>
          <label className={s.dateInput}>
            <span className={s.paneLabel}>From</span>
            <input
              type="date"
              value={value.kind === "range" ? (value.d1 ?? "") : ""}
              onChange={(e) => onChange({ kind: "range", d1: e.target.value || undefined, d2: value.kind === "range" ? value.d2 : undefined })}
            />
          </label>
          <label className={s.dateInput}>
            <span className={s.paneLabel}>To</span>
            <input
              type="date"
              value={value.kind === "range" ? (value.d2 ?? "") : ""}
              onChange={(e) => onChange({ kind: "range", d1: value.kind === "range" ? value.d1 : undefined, d2: e.target.value || undefined })}
            />
          </label>
        </div>
      )}
      <p className={s.paneNote}>Dates refer to when the organism was observed, not when it was uploaded.</p>
      {onDone && (
        <div className={s.paneActions}>
          <Button variant="primary" size="sm" onClick={onDone} style={{ width: 76 }}>
            Done
          </Button>
        </div>
      )}
    </div>
  );
}

/* ------------------------------ origin + media ------------------------------ */

type Origin = "any" | "wild" | "captive";

export function OriginField({ value, onChange, label = "Organism origin" }: { value: boolean | undefined; onChange: (v: boolean | undefined) => void; label?: string }) {
  const v: Origin = value === undefined ? "any" : value ? "captive" : "wild";
  return (
    <div>
      <span className={ui.fieldLabel} aria-hidden="true">
        {label}
      </span>
      <Segmented<Origin>
        legend={label}
        value={v}
        onChange={(o) => onChange(o === "any" ? undefined : o === "captive")}
        className={s.origin}
        options={[
          { value: "any", label: "Any" },
          { value: "wild", label: "Wild" },
          { value: "captive", label: "Captive or cultivated" },
        ]}
      />
    </div>
  );
}

export function MediaField({ draft, patch }: { draft: SearchFilters; patch: Patch }) {
  const status = draft.photos && draft.sounds ? "Photo and sound required" : draft.photos ? "Photo required" : draft.sounds ? "Sound required" : undefined; // nothing shown when unset (Steph, 2026-12-21)
  return (
    <fieldset className={s.media}>
      <legend className={s.mediaHead}>
        <span className={s.mediaTitle}>Media</span>
        {status && <span className={s.mediaStatus}>{status}</span>}
      </legend>
      <div className={s.mediaRow}>
        <Checkbox checked={!!draft.photos} onChange={(c) => patch({ photos: c || undefined })}>
          Has photos
        </Checkbox>
        <Checkbox checked={!!draft.sounds} onChange={(c) => patch({ sounds: c || undefined })}>
          Has sounds
        </Checkbox>
      </div>
    </fieldset>
  );
}
