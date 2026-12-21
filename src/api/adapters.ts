// Raw iNaturalist payloads -> domain types. Pure functions, no invented fields.

import type {
  CountResult,
  IdentifierCount,
  Observation,
  ObserverCount,
  Page,
  Photo,
  Place,
  RawIdentifierCount,
  RawObservation,
  RawObserverCount,
  RawPaged,
  RawPhoto,
  RawPlace,
  RawSpeciesCount,
  RawTaxon,
  RawUser,
  Taxon,
  TaxonCount,
  User,
} from "./types";

/** iNaturalist caps: page × per_page ≤ 10,000 for observations [OBSERVED 403 at page 51 × 200]. */
export const OBSERVATION_RESULT_WINDOW = 10_000;
/** species_counts returns at most 500 per page [OBSERVED: per_page=600 → per_page 500]. */
export const SPECIES_COUNTS_MAX_PER_PAGE = 500;

const LICENSE_LABELS: Record<string, string> = {
  cc0: "CC0",
  "cc-by": "CC BY",
  "cc-by-nc": "CC BY-NC",
  "cc-by-sa": "CC BY-SA",
  "cc-by-nd": "CC BY-ND",
  "cc-by-nc-sa": "CC BY-NC-SA",
  "cc-by-nc-nd": "CC BY-NC-ND",
  pd: "Public domain",
  gfdl: "GFDL",
};

export function licenseLabel(code: string | null | undefined): string {
  if (!code) return "All rights reserved";
  return LICENSE_LABELS[code.toLowerCase()] ?? code.toUpperCase();
}

/** iNaturalist photo URLs encode the size in the path: .../square.jpg → medium/large. */
function sized(url: string, size: "square" | "small" | "medium" | "large"): string {
  return url.replace(/\/(square|small|medium|large|original|thumb)\.(jpe?g|png|gif)/i, `/${size}.$2`);
}

export function adaptPhoto(p: RawPhoto): Photo {
  const base = p.url ?? p.square_url ?? p.medium_url ?? "";
  return {
    id: p.id,
    squareUrl: sized(base, "square"),
    smallUrl: sized(base, "small"),
    mediumUrl: p.medium_url ?? sized(base, "medium"),
    largeUrl: sized(base, "large"),
    licenseCode: p.license_code ?? null,
    licenseLabel: licenseLabel(p.license_code),
    attribution: p.attribution,
    width: p.original_dimensions?.width,
    height: p.original_dimensions?.height,
  };
}

export function adaptTaxon(t: RawTaxon): Taxon {
  return {
    id: t.id,
    name: t.name,
    rank: t.rank,
    rankLevel: t.rank_level,
    commonName: t.preferred_common_name || undefined,
    iconicTaxonName: t.iconic_taxon_name || undefined,
    ancestorIds: t.ancestor_ids ?? [],
    photo: t.default_photo ? adaptPhoto(t.default_photo) : undefined,
  };
}

export function adaptUser(u: RawUser): User {
  return { id: u.id, login: u.login, name: u.name || undefined, iconUrl: u.icon_url || undefined };
}

function parseLocation(o: RawObservation): Observation["location"] {
  if (!o.location || o.geoprivacy === "private") return null;
  const [lat, lng] = o.location.split(",").map(Number);
  if (lat === undefined || lng === undefined || !Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  return {
    lat,
    lng,
    obscured: o.obscured || o.geoprivacy === "obscured" || o.taxon_geoprivacy === "obscured",
    publicAccuracyM: o.public_positional_accuracy ?? undefined,
  };
}

export function adaptObservation(o: RawObservation): Observation {
  return {
    id: o.id,
    uri: o.uri,
    observedOn: o.observed_on ?? undefined,
    timeObservedAt: o.time_observed_at ?? undefined,
    createdAt: o.created_at,
    qualityGrade: o.quality_grade,
    geoprivacy: o.geoprivacy ?? undefined,
    taxonGeoprivacy: o.taxon_geoprivacy ?? undefined,
    location: parseLocation(o),
    placeGuess: o.place_guess ?? undefined,
    observationLicenseLabel: licenseLabel(o.license_code),
    communityTaxonId: o.community_taxon_id ?? undefined,
    identificationsCount: o.identifications_count,
    captive: o.captive,
    photos: (o.photos ?? []).map(adaptPhoto),
    soundsCount: (o.sounds ?? []).length,
    taxon: o.taxon ? adaptTaxon(o.taxon) : undefined,
    user: adaptUser(o.user),
  };
}

const count = (value: number, unit: CountResult["unit"], note?: string): CountResult => ({ value, unit, note });

export const SPECIES_COUNT_NOTE =
  "Counts leaf taxa: species, plus coarser taxa that have no finer identification in these results.";

function page<R, T>(raw: RawPaged<R>, unit: CountResult["unit"], map: (r: R) => T, maxWindow?: number, note?: string): Page<T> {
  return {
    total: count(raw.total_results, unit, note),
    page: raw.page,
    perPage: raw.per_page,
    items: raw.results.map(map),
    capped: maxWindow !== undefined && raw.total_results > maxWindow,
  };
}

export function adaptObservationsPage(raw: RawPaged<RawObservation>): Page<Observation> {
  return page(raw, "observations", adaptObservation, OBSERVATION_RESULT_WINDOW);
}

export function adaptSpeciesCountsPage(raw: RawPaged<RawSpeciesCount>): Page<TaxonCount> {
  return page(
    raw,
    "species",
    (r) => ({ taxon: adaptTaxon(r.taxon), observations: count(r.count, "observations") }),
    undefined,
    SPECIES_COUNT_NOTE,
  );
}

export function adaptObserversPage(raw: RawPaged<RawObserverCount>): Page<ObserverCount> {
  return page(raw, "observers", (r) => ({
    user: adaptUser(r.user),
    observations: count(r.observation_count, "observations"),
    species: count(r.species_count, "species"),
  }));
}

export function adaptIdentifiersPage(raw: RawPaged<RawIdentifierCount>): Page<IdentifierCount> {
  return page(raw, "identifiers", (r) => ({ user: adaptUser(r.user), identifications: count(r.count, "identifications") }));
}

export function adaptPlace(p: RawPlace): Place {
  return {
    id: p.id,
    name: p.name,
    displayName: p.display_name,
    placeType: p.place_type ?? undefined,
    adminLevel: p.admin_level ?? undefined,
    geometry: p.geometry_geojson ?? undefined,
    boundingBox: p.bounding_box_geojson ?? undefined,
  };
}

/** taxa/{id} and the autocomplete fixture both return { results: [...] }: pick the matching id. */
export function pickTaxon(raw: RawPaged<RawTaxon> | { results: RawTaxon[] }, id: number): Taxon | undefined {
  const t = raw.results.find((r) => r.id === id);
  return t ? adaptTaxon(t) : undefined;
}
