// Recorded REAL responses from api.inaturalist.org (GET, no auth). Each JSON file holds
// { request_url, method, retrieved_at, status, response }. Recorded with
// scripts/record-fixtures.mjs on 2026-12-21. Nothing here is edited or invented.
//
// Matching is deliberately narrow: a fixture is returned only when the request is the
// recorded example search. Anything else throws "fixture_missing" in the client.

import discoverObservations from "./discover-observations.json";
import discoverSpecies from "./discover-species-counts.json";
import discoverObservers from "./discover-observers.json";
import discoverIdentifiers from "./discover-identifiers.json";
import researchObservations from "./research-observations.json";
import researchSpecies from "./research-species-counts.json";
import researchObservers from "./research-observers.json";
import researchIdentifiers from "./research-identifiers.json";
import emptyObservations from "./empty-observations.json";
import featuredGlobal from "./featured-global.json";
import place14 from "./place-14.json";
import place68542 from "./place-68542.json";
import taxon47157 from "./taxon-47157.json";
import taxaButter from "./taxa-autocomplete-butter.json";
import taxaAmphib from "./taxa-autocomplete-amphib.json";
import placesYosemite from "./places-autocomplete-yosemite.json";
import placesCalifornia from "./places-autocomplete-california.json";

export interface Fixture {
  request_url: string;
  method: "GET";
  retrieved_at: string;
  status: number;
  response: unknown;
}

const fx = (x: unknown) => x as Fixture;

export const ALL_FIXTURES: Record<string, Fixture> = {
  "discover-observations": fx(discoverObservations),
  "discover-species-counts": fx(discoverSpecies),
  "discover-observers": fx(discoverObservers),
  "discover-identifiers": fx(discoverIdentifiers),
  "research-observations": fx(researchObservations),
  "research-species-counts": fx(researchSpecies),
  "research-observers": fx(researchObservers),
  "research-identifiers": fx(researchIdentifiers),
  "empty-observations": fx(emptyObservations),
  "featured-global": fx(featuredGlobal),
  "place-14": fx(place14),
  "place-68542": fx(place68542),
  "taxon-47157": fx(taxon47157),
  "taxa-autocomplete-butter": fx(taxaButter),
  "taxa-autocomplete-amphib": fx(taxaAmphib),
  "places-autocomplete-yosemite": fx(placesYosemite),
  "places-autocomplete-california": fx(placesCalifornia),
};

type Params = Array<[string, string]>;
const get = (p: Params, k: string) => p.find(([key]) => key === k)?.[1];

/** Which recorded example search does this request match? */
function exampleSearch(p: Params): "discover" | "research" | "empty" | "featured" | undefined {
  const taxon = get(p, "taxon_id");
  const place = get(p, "place_id");
  const month = get(p, "month");
  if (taxon === "47157" && place === "68542") return month === "1" ? "empty" : "discover";
  if (taxon === "20978" && place === "14") return "research";
  // Featured = the landing request only (RG + photos, nothing else), never an arbitrary search.
  const FEATURED_KEYS = new Set(["verifiable", "quality_grade", "photos", "spam", "order_by", "order", "page", "per_page", "fields", "locale"]);
  if (get(p, "quality_grade") === "research" && get(p, "photos") === "true" && p.every(([k]) => FEATURED_KEYS.has(k))) return "featured";
  return undefined;
}

export function findFixture(path: string, params: Params): Fixture | undefined {
  const q = (get(params, "q") ?? "").toLowerCase();
  switch (path) {
    case "/v1/taxa/autocomplete":
      if ("butterflies".startsWith(q) || q.startsWith("butter")) return ALL_FIXTURES["taxa-autocomplete-butter"];
      if ("amphibia".startsWith(q) || q.startsWith("amphib")) return ALL_FIXTURES["taxa-autocomplete-amphib"];
      return undefined;
    case "/v1/places/autocomplete":
      if (q.length >= 3 && "yosemite".startsWith(q)) return ALL_FIXTURES["places-autocomplete-yosemite"];
      if (q.length >= 3 && "california".startsWith(q)) return ALL_FIXTURES["places-autocomplete-california"];
      return undefined;
    case "/v1/places/14":
      return ALL_FIXTURES["place-14"];
    case "/v1/places/68542":
      return ALL_FIXTURES["place-68542"];
    case "/v1/taxa/47157":
      return ALL_FIXTURES["taxon-47157"];
    case "/v1/taxa/20978":
      // No separate taxa/20978 recording: the recorded autocomplete response contains the
      // same real taxon record (adapters pick the result whose id matches).
      return ALL_FIXTURES["taxa-autocomplete-amphib"];
  }
  const ex = exampleSearch(params);
  if (!ex) return undefined;
  // Serve a recording only for the exact search it recorded (page 1). Any other filter,
  // sort or page is "not recorded" rather than silently showing the wrong data (QA-03).
  const fx = pickExample(path, ex);
  return fx && sameSearch(params, fx, path === "/v2/observations") ? fx : undefined;
}

function pickExample(path: string, ex: "discover" | "research" | "empty" | "featured"): Fixture | undefined {
  const agg = ex === "discover" || ex === "research";
  switch (path) {
    case "/v2/observations":
      return ex === "featured" ? ALL_FIXTURES["featured-global"] : ALL_FIXTURES[`${ex}-observations`];
    case "/v2/observations/species_counts":
      return agg ? ALL_FIXTURES[`${ex}-species-counts`] : undefined;
    case "/v2/observations/observers":
      return agg ? ALL_FIXTURES[`${ex}-observers`] : undefined;
    case "/v2/observations/identifiers":
      return agg ? ALL_FIXTURES[`${ex}-identifiers`] : undefined;
  }
  return undefined;
}

/** Params that don't change which records match (presentation and paging size). */
const PRESENTATION = new Set(["fields", "per_page", "locale", "page"]);

function sameSearch(params: Params, fx: Fixture, compareOrder: boolean): boolean {
  const page = get(params, "page");
  if (page !== undefined && page !== "1") return false;
  const norm = (p: Params) =>
    p
      .filter(([k, v]) => !PRESENTATION.has(k) && v !== "")
      .map(([k, v]) => `${k}=${v}`)
      .sort()
      .join("&");
  const rec = new URL(fx.request_url);
  // Sort only matters for observation lists; aggregate endpoints ignore it.
  const strip = (p: Params) => (compareOrder ? p : p.filter(([k]) => k !== "order_by" && k !== "order"));
  return norm(strip(params)) === norm(strip([...rec.searchParams.entries()]));
}
