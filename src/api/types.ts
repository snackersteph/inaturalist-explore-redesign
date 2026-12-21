// Domain and raw types for the iNaturalist API.
// Every raw field below was seen in a real response recorded in src/fixtures (2026-12-21).
// Nothing here is invented: if a field is optional it is because real payloads omit or null it.

/* ------------------------------------------------------------------ */
/* Raw payloads (as returned by api.inaturalist.org)                   */
/* ------------------------------------------------------------------ */

export interface RawPaged<T> {
  total_results: number;
  page: number;
  per_page: number;
  results: T[];
}

export interface RawPhoto {
  id: number;
  url: string; // square-size URL; larger sizes are made by swapping "square" in the path
  license_code: string | null; // null = all rights reserved
  attribution: string;
  original_dimensions?: { width: number; height: number } | null;
  square_url?: string;
  medium_url?: string;
}

export interface RawSound {
  id: number;
  license_code: string | null;
  attribution: string;
}

export interface RawTaxon {
  id: number;
  name: string;
  rank: string;
  rank_level: number;
  preferred_common_name?: string | null;
  iconic_taxon_name?: string | null;
  ancestor_ids?: number[];
  default_photo?: RawPhoto | null;
  matched_term?: string;
  observations_count?: number;
  is_active?: boolean;
}

export interface RawUser {
  id: number;
  login: string;
  name?: string | null;
  icon_url?: string | null;
}

export interface RawObservation {
  id: number;
  uuid: string;
  uri: string;
  observed_on: string | null;
  time_observed_at: string | null;
  created_at: string;
  quality_grade: "research" | "needs_id" | "casual";
  geoprivacy: "open" | "obscured" | "private" | null;
  taxon_geoprivacy: "open" | "obscured" | "private" | null;
  obscured: boolean;
  location: string | null; // "lat,lng" — already the PUBLIC (possibly obscured) point
  mappable: boolean;
  place_guess: string | null;
  positional_accuracy: number | null;
  public_positional_accuracy: number | null;
  license_code: string | null;
  community_taxon_id: number | null;
  identifications_count: number;
  comments_count: number;
  captive: boolean;
  photos: RawPhoto[];
  sounds: RawSound[];
  taxon: RawTaxon | null;
  user: RawUser;
}

export interface RawSpeciesCount {
  count: number;
  taxon: RawTaxon;
}

export interface RawObserverCount {
  observation_count: number;
  species_count: number;
  user: RawUser;
}

export interface RawIdentifierCount {
  count: number;
  user: RawUser;
}

export interface RawGeoJSON {
  type: "Polygon" | "MultiPolygon";
  coordinates: number[][][] | number[][][][];
}

export interface RawPlace {
  id: number;
  name: string;
  display_name: string;
  place_type: number | null;
  admin_level: number | null;
  bbox_area?: number | null;
  location?: string | null;
  bounding_box_geojson?: RawGeoJSON | null;
  geometry_geojson?: RawGeoJSON | null;
}

/* ------------------------------------------------------------------ */
/* Domain types                                                        */
/* ------------------------------------------------------------------ */

/** Quality grade is a data-quality category, NOT a confidence score. */
export type QualityGrade = "research" | "needs_id" | "casual";

export interface Photo {
  id: number;
  squareUrl: string;
  /** 240px on the long side; for thumbnails larger than the 75px square. */
  smallUrl: string;
  mediumUrl: string;
  largeUrl: string;
  /** Normalized license, e.g. "CC BY-NC". "All rights reserved" when the API gives null. */
  licenseLabel: string;
  licenseCode: string | null;
  /** Exact attribution string from iNaturalist. Always shown with the photo. */
  attribution: string;
  width?: number;
  height?: number;
}

export interface Taxon {
  id: number;
  name: string; // scientific name
  rank: string;
  rankLevel: number;
  commonName?: string;
  iconicTaxonName?: string;
  ancestorIds: number[];
  photo?: Photo;
}

export interface User {
  id: number;
  login: string;
  name?: string;
  iconUrl?: string;
}

export type Geoprivacy = "open" | "obscured" | "private";

export interface ObservationLocation {
  /** Public coordinates only. When obscured, this is the randomized public point. */
  lat: number;
  lng: number;
  /** True when the observer or the taxon obscures the location. Never reconstruct it. */
  obscured: boolean;
  /** Public uncertainty in metres (larger when obscured). */
  publicAccuracyM?: number;
}

export interface Observation {
  id: number;
  uri: string;
  observedOn?: string; // YYYY-MM-DD
  timeObservedAt?: string;
  createdAt: string;
  qualityGrade: QualityGrade;
  geoprivacy?: Geoprivacy;
  taxonGeoprivacy?: Geoprivacy;
  /** Null when no public location exists (e.g. private geoprivacy). */
  location: ObservationLocation | null;
  placeGuess?: string;
  observationLicenseLabel: string;
  communityTaxonId?: number;
  identificationsCount: number;
  captive: boolean;
  photos: Photo[];
  soundsCount: number;
  taxon?: Taxon;
  user: User;
}

export interface Place {
  id: number;
  name: string;
  displayName: string;
  placeType?: number;
  adminLevel?: number;
  geometry?: RawGeoJSON;
  boundingBox?: RawGeoJSON;
}

/** Every count says what it counts. */
export type CountUnit = "observations" | "species" | "identifiers" | "observers" | "identifications";

export interface CountResult {
  value: number;
  unit: CountUnit;
  /** Explanation shown with the count, e.g. leaf-taxa counting rule. */
  note?: string;
}

export interface TaxonCount {
  taxon: Taxon;
  observations: CountResult;
}

export interface ObserverCount {
  user: User;
  observations: CountResult;
  species: CountResult;
}

export interface IdentifierCount {
  user: User;
  identifications: CountResult;
}

export interface Page<T> {
  total: CountResult;
  page: number;
  perPage: number;
  items: T[];
  /** True when the API cannot page beyond this (page × per_page ≤ 10,000; species_counts ≤ 500 per page). */
  capped: boolean;
}

/* ------------------------------------------------------------------ */
/* Search filters (committed state). Mirrors live iNaturalist params.  */
/* ------------------------------------------------------------------ */

export interface Bounds {
  swlat: number;
  swlng: number;
  nelat: number;
  nelng: number;
}

export interface Circle {
  lat: number;
  lng: number;
  radius: number; // km
}

export type DateFilter =
  | { kind: "any" }
  | { kind: "on"; on: string }
  | { kind: "range"; d1?: string; d2?: string }
  | { kind: "months"; months: number[] };

export interface SearchFilters {
  taxonId?: number;
  /** Selected iNaturalist Place. Mutually exclusive with bounds/circle, as on live Explore. */
  placeId?: number;
  bounds?: Bounds;
  circle?: Circle;
  date: DateFilter;
  /** undefined = any, false = wild, true = captive/cultivated */
  captive?: boolean;
  photos?: boolean;
  sounds?: boolean;
  /** Empty = no explicit grade (verifiable default applies). */
  qualityGrades: QualityGrade[];
  /** Live default is true. false means verifiable=any. */
  verifiable: boolean;
  iconicTaxa: string[];
  hrank?: string;
  lrank?: string;
  native?: boolean;
  introduced?: boolean;
  threatened?: boolean;
  userId?: string;
  projectId?: string;
  license?: string;
  photoLicense?: string;
  q?: string;
  orderBy?: "observed_on" | "created_at" | "id" | "votes";
  order?: "asc" | "desc";
}

export const DEFAULT_FILTERS: SearchFilters = {
  date: { kind: "any" },
  qualityGrades: [],
  verifiable: true,
  iconicTaxa: [],
};
