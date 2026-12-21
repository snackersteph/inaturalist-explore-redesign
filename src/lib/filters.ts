// SearchFilters <-> URL params <-> API params, plus the Identify / export link-outs.
//
// The app URL uses the SAME parameter names as live iNaturalist Explore
// (https://www.inaturalist.org/observations?...), so a deep link can be compared with,
// or pasted into, the live site. See docs/audit.md §B for the observed behavior.

import { DEFAULT_FILTERS, type Bounds, type Circle, type DateFilter, type QualityGrade, type SearchFilters } from "../api/types";

export type ParamEntries = Array<[string, string]>;

const QUALITY: QualityGrade[] = ["research", "needs_id", "casual"];
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/* ------------------------------ helpers ------------------------------ */

function num(v: string | null): number | undefined {
  if (v === null || v.trim() === "") return undefined;
  const n = Number(v);
  return Number.isFinite(n) ? n : undefined;
}

function bool(v: string | null): boolean | undefined {
  if (v === "true") return true;
  if (v === "false") return false;
  return undefined;
}

function list(v: string | null): string[] {
  if (!v) return [];
  return v
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

/** Read a param that live iNaturalist may write as `key=a,b` or as repeated `key[]=a`. */
function readList(p: URLSearchParams, key: string): string[] {
  const out = [...list(p.get(key)), ...p.getAll(`${key}[]`).flatMap((v) => list(v))];
  return [...new Set(out)];
}

/** Encode, but keep commas readable (live iNaturalist writes month=3,4,5,6). */
export function toQueryString(entries: ParamEntries): string {
  return entries.map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v).replace(/%2C/g, ",")}`).join("&");
}

/* ------------------------- URL -> SearchFilters ------------------------ */

export function filtersFromUrl(search: string | URLSearchParams): SearchFilters {
  const p = typeof search === "string" ? new URLSearchParams(search) : search;
  const f: SearchFilters = { ...DEFAULT_FILTERS, qualityGrades: [], iconicTaxa: [], date: { kind: "any" } };

  f.taxonId = num(p.get("taxon_id"));
  const placeId = p.get("place_id");
  f.placeId = placeId === "any" ? undefined : num(placeId);

  const swlat = num(p.get("swlat"));
  const swlng = num(p.get("swlng"));
  const nelat = num(p.get("nelat"));
  const nelng = num(p.get("nelng"));
  if (swlat !== undefined && swlng !== undefined && nelat !== undefined && nelng !== undefined) {
    f.bounds = { swlat, swlng, nelat, nelng };
  }
  const lat = num(p.get("lat"));
  const lng = num(p.get("lng"));
  const radius = num(p.get("radius"));
  if (lat !== undefined && lng !== undefined && radius !== undefined) f.circle = { lat, lng, radius };

  // Place and custom geometry are mutually exclusive (live: "Redo search in map" sets place_id=any).
  if (f.bounds || f.circle) f.placeId = undefined;
  if (f.circle) f.bounds = undefined;

  f.date = dateFromParams(p);
  f.captive = bool(p.get("captive"));
  f.photos = bool(p.get("photos")) === true ? true : undefined;
  f.sounds = bool(p.get("sounds")) === true ? true : undefined;
  f.qualityGrades = readList(p, "quality_grade").filter((q): q is QualityGrade => (QUALITY as string[]).includes(q));
  f.verifiable = p.get("verifiable") !== "any" && p.get("verifiable") !== "false";
  f.iconicTaxa = readList(p, "iconic_taxa");
  f.hrank = p.get("hrank") || undefined;
  f.lrank = p.get("lrank") || undefined;
  f.native = bool(p.get("native")) === true ? true : undefined;
  f.introduced = bool(p.get("introduced")) === true ? true : undefined;
  f.threatened = bool(p.get("threatened")) === true ? true : undefined;
  f.userId = p.get("user_id") || undefined;
  f.projectId = p.get("project_id") || undefined;
  f.license = p.get("license") || undefined;
  f.photoLicense = p.get("photo_license") || undefined;
  f.q = p.get("q") || undefined;
  const orderBy = p.get("order_by");
  if (orderBy === "observed_on" || orderBy === "created_at" || orderBy === "id" || orderBy === "votes") f.orderBy = orderBy;
  const order = p.get("order");
  if (order === "asc" || order === "desc") f.order = order;
  return f;
}

function dateFromParams(p: URLSearchParams): DateFilter {
  const on = p.get("on");
  if (on && DATE_RE.test(on)) return { kind: "on", on };
  const d1 = p.get("d1") ?? undefined;
  const d2 = p.get("d2") ?? undefined;
  if ((d1 && DATE_RE.test(d1)) || (d2 && DATE_RE.test(d2))) {
    return { kind: "range", d1: d1 && DATE_RE.test(d1) ? d1 : undefined, d2: d2 && DATE_RE.test(d2) ? d2 : undefined };
  }
  const months = readList(p, "month")
    .map(Number)
    .filter((m) => Number.isInteger(m) && m >= 1 && m <= 12);
  if (months.length) return { kind: "months", months: [...new Set(months)].sort((a, b) => a - b) };
  return { kind: "any" };
}

/* ------------------------- SearchFilters -> URL ------------------------ */

/**
 * Filter params in a stable order. This order is also the order the Identify link uses,
 * which reproduces the live link for the audited cases (docs/audit.md §B.6).
 */
export function filtersToEntries(f: SearchFilters): ParamEntries {
  const e: ParamEntries = [];
  if (f.circle) {
    e.push(["lat", String(f.circle.lat)], ["lng", String(f.circle.lng)], ["radius", String(f.circle.radius)]);
  }
  if (f.iconicTaxa.length) e.push(["iconic_taxa", f.iconicTaxa.join(",")]);
  if (f.placeId !== undefined) e.push(["place_id", String(f.placeId)]);
  if (f.taxonId !== undefined) e.push(["taxon_id", String(f.taxonId)]);
  if (f.bounds) {
    e.push(["swlng", String(f.bounds.swlng)], ["swlat", String(f.bounds.swlat)], ["nelng", String(f.bounds.nelng)], ["nelat", String(f.bounds.nelat)]);
  }
  switch (f.date.kind) {
    case "on":
      e.push(["on", f.date.on]);
      break;
    case "range":
      if (f.date.d1) e.push(["d1", f.date.d1]);
      if (f.date.d2) e.push(["d2", f.date.d2]);
      break;
    case "months":
      if (f.date.months.length) e.push(["month", f.date.months.join(",")]);
      break;
    case "any":
      break;
  }
  if (f.qualityGrades.length) e.push(["quality_grade", f.qualityGrades.join(",")]);
  if (f.captive !== undefined) e.push(["captive", String(f.captive)]);
  if (f.photos) e.push(["photos", "true"]);
  if (f.sounds) e.push(["sounds", "true"]);
  if (!f.verifiable) e.push(["verifiable", "any"]);
  if (f.hrank) e.push(["hrank", f.hrank]);
  if (f.lrank) e.push(["lrank", f.lrank]);
  if (f.native) e.push(["native", "true"]);
  if (f.introduced) e.push(["introduced", "true"]);
  if (f.threatened) e.push(["threatened", "true"]);
  if (f.userId) e.push(["user_id", f.userId]);
  if (f.projectId) e.push(["project_id", f.projectId]);
  if (f.license) e.push(["license", f.license]);
  if (f.photoLicense) e.push(["photo_license", f.photoLicense]);
  if (f.q) e.push(["q", f.q]);
  if (f.orderBy) e.push(["order_by", f.orderBy]);
  if (f.order) e.push(["order", f.order]);
  return e;
}

export function filtersToUrlSearch(f: SearchFilters, extra: ParamEntries = []): string {
  const qs = toQueryString([...filtersToEntries(f), ...extra]);
  return qs ? `?${qs}` : "";
}

/* ------------------------- SearchFilters -> API ------------------------ */

/** Params for api.inaturalist.org observation endpoints (and tile URLs). */
export function filtersToApiParams(f: SearchFilters): ParamEntries {
  const e = filtersToEntries(f).filter(([k]) => k !== "verifiable" && k !== "order_by" && k !== "order");
  // Live Explore always sends verifiable=true by default, and spam=false. [OBSERVED]
  // The v2 API rejects verifiable=any with HTTP 422 [OBSERVED 2026-12-20, QA-02], so an
  // unrestricted search simply omits the parameter. Web URLs (Identify, export) keep "any".
  if (f.verifiable) e.unshift(["verifiable", "true"]);
  e.push(["spam", "false"]);
  return e;
}

/** Stable, normalized key for TanStack Query. */
export function filtersKey(f: SearchFilters): string {
  return toQueryString(filtersToApiParams(f));
}

/* ----------------------- Identify / export links ----------------------- */

const ARRAY_KEYS = new Set(["month", "iconic_taxa"]);

/**
 * Reproduces the link that live Explore puts behind Filters → Identify (and Download, Atom):
 *   verifiable, page=1, spam=false, then the search params, with arrays as `key[]=`,
 *   then place_id=any when no Place is selected, then empty user_id / project_id,
 *   then the bounding-box and circle keys (empty when unused) unless a circle is set.
 * Recorded examples: docs/audit.md §B.6; tests: src/lib/filters.test.ts.
 */
export function buildLiveLinkEntries(f: SearchFilters): ParamEntries {
  const out: ParamEntries = [
    ["verifiable", f.verifiable ? "true" : "any"],
    ["page", "1"],
    ["spam", "false"],
  ];
  for (const [k, v] of filtersToEntries(f)) {
    if (k === "verifiable") continue;
    if (k === "swlng" || k === "swlat" || k === "nelng" || k === "nelat") continue; // appended below
    if (k === "user_id" || k === "project_id") continue; // appended below
    if (ARRAY_KEYS.has(k)) for (const item of v.split(",")) out.push([`${k}[]`, item]);
    else out.push([k, v]);
  }
  if (f.placeId === undefined) out.push(["place_id", "any"]);
  out.push(["user_id", f.userId ?? ""], ["project_id", f.projectId ?? ""]);
  if (!f.circle) {
    const b: Partial<Bounds> = f.bounds ?? {};
    out.push(
      ["swlng", b.swlng !== undefined ? String(b.swlng) : ""],
      ["swlat", b.swlat !== undefined ? String(b.swlat) : ""],
      ["nelng", b.nelng !== undefined ? String(b.nelng) : ""],
      ["nelat", b.nelat !== undefined ? String(b.nelat) : ""],
      ["lat", ""],
      ["lng", ""],
      ["radius", ""],
    );
  }
  return out;
}

function liveLinkQuery(f: SearchFilters): string {
  // Live encodes brackets (%5B%5D) and leaves other characters as-is.
  return buildLiveLinkEntries(f)
    .map(([k, v]) => `${k.replace("[]", "%5B%5D")}=${encodeURIComponent(v).replace(/%2C/g, ",")}`)
    .join("&");
}

export const INAT_ORIGIN = "https://www.inaturalist.org";

export function buildIdentifyUrl(f: SearchFilters): string {
  return `${INAT_ORIGIN}/observations/identify?${liveLinkQuery(f)}`;
}

export function buildExportUrl(f: SearchFilters): string {
  return `${INAT_ORIGIN}/observations/export?${liveLinkQuery(f)}`;
}

export function buildAtomUrl(f: SearchFilters): string {
  return `${INAT_ORIGIN}/observations.atom?${liveLinkQuery(f)}`;
}

/** The same search on live Explore (useful "open on iNaturalist" link). */
export function buildLiveExploreUrl(f: SearchFilters): string {
  return `${INAT_ORIGIN}/observations${filtersToUrlSearch(f)}`;
}

/* ------------------------------ misc ------------------------------ */

export function isDefaultFilters(f: SearchFilters): boolean {
  return filtersToEntries(f).length === 0;
}

export function hasCustomGeometry(f: SearchFilters): f is SearchFilters & ({ bounds: Bounds } | { circle: Circle }) {
  return Boolean(f.bounds || f.circle);
}

/* ------------------------------ map tiles ------------------------------ */

/**
 * iNaturalist v1 map tiles for the committed search (docs/api-notes.md: v1 tiles send CORS
 * headers; the v2 tiles host does not). Tiles carry the same filters as the list.
 */
export function buildTileUrl(f: SearchFilters, style: "grid" | "points" | "heatmap", opts: { color?: string; apiOrigin?: string } = {}): string {
  const apiOrigin = opts.apiOrigin ?? "https://api.inaturalist.org";
  const entries = filtersToApiParams(f).filter(([k]) => k !== "spam");
  if (opts.color) entries.push(["color", opts.color]);
  const qs = toQueryString(entries);
  return `${apiOrigin}/v1/${style}/{z}/{x}/{y}.png?${qs}`;
}
