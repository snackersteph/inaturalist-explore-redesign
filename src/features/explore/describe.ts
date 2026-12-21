// Human-readable labels for filters: chips, summaries and titles.
import type { DateFilter, Photo, Place, QualityGrade, SearchFilters, Taxon } from "../../api/types";

export const MONTHS_LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const QUALITY_LABEL: Record<QualityGrade, string> = { research: "Research Grade", needs_id: "Needs ID", casual: "Casual" };

export const LICENSES: Array<{ value: string; label: string }> = [
  { value: "cc0", label: "CC0" },
  { value: "cc-by", label: "CC BY" },
  { value: "cc-by-nc", label: "CC BY-NC" },
  { value: "cc-by-sa", label: "CC BY-SA" },
  { value: "cc-by-nd", label: "CC BY-ND" },
  { value: "cc-by-nc-sa", label: "CC BY-NC-SA" },
  { value: "cc-by-nc-nd", label: "CC BY-NC-ND" },
];

export const RANKS = ["kingdom", "phylum", "class", "order", "family", "genus", "species", "subspecies"];

export const ICONIC_TAXA = [
  "Plantae",
  "Aves",
  "Insecta",
  "Fungi",
  "Mammalia",
  "Reptilia",
  "Amphibia",
  "Actinopterygii",
  "Mollusca",
  "Arachnida",
  "Animalia",
  "Chromista",
  "Protozoa",
];

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function fmtDate(iso: string, opts: Intl.DateTimeFormatOptions = { month: "short", day: "numeric", year: "numeric" }): string {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  if (!y || !m) return iso;
  return new Date(Date.UTC(y, m - 1, d ?? 1)).toLocaleDateString("en-US", { ...opts, timeZone: "UTC" });
}

function monthsLabel(months: number[]): string {
  const sorted = [...months].sort((a, b) => a - b);
  const contiguous = sorted.every((m, i) => i === 0 || m === sorted[i - 1]! + 1);
  if (sorted.length === 1) return MONTHS_LONG[sorted[0]! - 1]!;
  if (contiguous && sorted.length > 2) return `${MONTHS_LONG[sorted[0]! - 1]}–${MONTHS_LONG[sorted[sorted.length - 1]! - 1]}`;
  return sorted.map((m) => MONTHS_SHORT[m - 1]).join(", ");
}

/** Short label: "March–June", "Jan 2020 – Dec 2025", "Any time". */
export function dateLabel(d: DateFilter): string {
  switch (d.kind) {
    case "any":
      return "Any time";
    case "on":
      return fmtDate(d.on);
    case "months":
      return monthsLabel(d.months);
    case "range": {
      const f = (iso: string) => fmtDate(iso, { month: "short", year: "numeric" });
      if (d.d1 && d.d2) return `${f(d.d1)} – ${f(d.d2)}`;
      if (d.d1) return `From ${f(d.d1)}`;
      if (d.d2) return `Until ${f(d.d2)}`;
      return "Any time";
    }
  }
}

/** Long label: "Jan 1, 2020 – Dec 31, 2025". */
export function dateLabelLong(d: DateFilter): string {
  if (d.kind === "range") {
    if (d.d1 && d.d2) return `${fmtDate(d.d1)} – ${fmtDate(d.d2)}`;
    if (d.d1) return `From ${fmtDate(d.d1)}`;
    if (d.d2) return `Until ${fmtDate(d.d2)}`;
  }
  return dateLabel(d);
}

export function taxonLabel(t: Taxon | undefined | null): string | undefined {
  if (!t) return undefined;
  return t.commonName ? cap(t.commonName) : t.name;
}

export interface Names {
  taxon?: Taxon | null;
  place?: Place | null;
  /** Research shows "California, United States"; Discover shows "Yosemite National Park". */
  longPlace?: boolean;
}

export function placeLabel(f: SearchFilters, n: Names): string {
  if (f.bounds) return "Custom map area";
  if (f.circle) return `Within ${f.circle.radius} km of ${f.circle.lat.toFixed(2)}, ${f.circle.lng.toFixed(2)}`;
  if (f.placeId !== undefined) return (n.longPlace ? n.place?.displayName : n.place?.name) ?? `Place ${f.placeId}`;
  return "Anywhere in the world";
}

export interface Chip {
  key: string;
  label: string;
  remove: (f: SearchFilters) => SearchFilters;
}

/** Applied-filter chips, in the mock's order: what, where, when, origin, media, then the rest. */
export function filterChips(f: SearchFilters, n: Names): Chip[] {
  const c: Chip[] = [];
  if (f.taxonId !== undefined) c.push({ key: "taxon", label: taxonLabel(n.taxon) ?? `Taxon ${f.taxonId}`, remove: (x) => ({ ...x, taxonId: undefined }) });
  if (f.placeId !== undefined || f.bounds || f.circle)
    c.push({ key: "place", label: placeLabel(f, n), remove: (x) => ({ ...x, placeId: undefined, bounds: undefined, circle: undefined }) });
  if (f.date.kind !== "any") c.push({ key: "date", label: dateLabel(f.date), remove: (x) => ({ ...x, date: { kind: "any" } }) });
  for (const q of f.qualityGrades)
    c.push({ key: `q-${q}`, label: QUALITY_LABEL[q], remove: (x) => ({ ...x, qualityGrades: x.qualityGrades.filter((g) => g !== q) }) });
  if (f.captive !== undefined)
    c.push({ key: "captive", label: f.captive ? "Captive or cultivated" : "Wild", remove: (x) => ({ ...x, captive: undefined }) });
  if (f.photos) c.push({ key: "photos", label: n.longPlace ? "Photographs required" : "Has photos", remove: (x) => ({ ...x, photos: undefined }) });
  if (f.sounds) c.push({ key: "sounds", label: n.longPlace ? "Sounds required" : "Has sounds", remove: (x) => ({ ...x, sounds: undefined }) });
  for (const i of f.iconicTaxa) c.push({ key: `i-${i}`, label: i, remove: (x) => ({ ...x, iconicTaxa: x.iconicTaxa.filter((v) => v !== i) }) });
  if (f.hrank) c.push({ key: "hrank", label: `Highest rank: ${f.hrank}`, remove: (x) => ({ ...x, hrank: undefined }) });
  if (f.lrank) c.push({ key: "lrank", label: `Lowest rank: ${f.lrank}`, remove: (x) => ({ ...x, lrank: undefined }) });
  if (f.native) c.push({ key: "native", label: "Native", remove: (x) => ({ ...x, native: undefined }) });
  if (f.introduced) c.push({ key: "introduced", label: "Introduced", remove: (x) => ({ ...x, introduced: undefined }) });
  if (f.threatened) c.push({ key: "threatened", label: "Threatened", remove: (x) => ({ ...x, threatened: undefined }) });
  if (!f.verifiable) c.push({ key: "verifiable", label: "Includes unverifiable", remove: (x) => ({ ...x, verifiable: true }) });
  if (f.userId) c.push({ key: "user", label: `Observer: ${f.userId}`, remove: (x) => ({ ...x, userId: undefined }) });
  if (f.projectId) c.push({ key: "project", label: `Project: ${f.projectId}`, remove: (x) => ({ ...x, projectId: undefined }) });
  if (f.license) c.push({ key: "license", label: `Observation license: ${licenseName(f.license)}`, remove: (x) => ({ ...x, license: undefined }) });
  if (f.photoLicense) c.push({ key: "plicense", label: `Photo license: ${licenseName(f.photoLicense)}`, remove: (x) => ({ ...x, photoLicense: undefined }) });
  if (f.q) c.push({ key: "q", label: `“${f.q}”`, remove: (x) => ({ ...x, q: undefined }) });
  return c;
}

/** Attribution + license for any photo we show, however small (QA-05). */
export function creditText(photo: Photo): string {
  if (/rights reserved|cc[ -]|public domain|cc0/i.test(photo.attribution)) return photo.attribution;
  return `${photo.attribution} · ${photo.licenseLabel}`;
}

export function licenseName(v: string): string {
  return v
    .split(",")
    .map((x) => LICENSES.find((l) => l.value === x.toLowerCase())?.label ?? x.toUpperCase())
    .join(", ");
}

/** Filters only the Research builder can set (RS2: kept applied when switching to Discover). */
export function researchOnlyChips(f: SearchFilters, n: Names): Chip[] {
  const discoverKeys = new Set(["taxon", "place", "date", "captive", "photos", "sounds"]);
  return filterChips(f, n).filter((c) => !discoverKeys.has(c.key));
}

export const nf = new Intl.NumberFormat("en-US");

export function plural(n: number, one: string, many: string): string {
  return `${nf.format(n)} ${n === 1 ? one : many}`;
}

export function rankLabel(rank: string): string {
  return cap(rank);
}
