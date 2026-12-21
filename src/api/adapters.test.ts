import { describe, expect, it } from "vitest";
import { ALL_FIXTURES, findFixture } from "../fixtures";
import {
  adaptIdentifiersPage,
  adaptObservationsPage,
  adaptObserversPage,
  adaptSpeciesCountsPage,
  licenseLabel,
  pickTaxon,
} from "./adapters";
import type { RawPaged, RawObservation, RawSpeciesCount, RawObserverCount, RawIdentifierCount, RawTaxon } from "./types";

const resp = <T>(name: string) => ALL_FIXTURES[name]!.response as T;

describe("fixtures are real, recorded responses", () => {
  for (const [name, f] of Object.entries(ALL_FIXTURES)) {
    it(`${name} carries its source URL and retrieval date`, () => {
      expect(f.request_url).toMatch(/^https:\/\/api\.inaturalist\.org\//);
      expect(f.method).toBe("GET");
      expect(Number.isNaN(Date.parse(f.retrieved_at))).toBe(false);
      expect(f.status).toBe(200);
    });
  }
});

describe("adapters", () => {
  it("adapts observations and keeps the count unit", () => {
    const p = adaptObservationsPage(resp<RawPaged<RawObservation>>("discover-observations"));
    expect(p.total.unit).toBe("observations");
    expect(p.total.value).toBe(3790);
    expect(p.items.length).toBe(6);
    const o = p.items[0]!;
    expect(o.uri).toMatch(/^https:\/\/www\.inaturalist\.org\/observations\/\d+$/);
    expect(o.photos[0]!.attribution.length).toBeGreaterThan(0);
    expect(o.photos[0]!.mediumUrl).toMatch(/\/medium\./);
  });

  it("keeps obscured locations marked as obscured (never reconstructs them)", () => {
    const p = adaptObservationsPage(resp<RawPaged<RawObservation>>("research-observations"));
    const obscured = p.items.filter((o) => o.location?.obscured);
    expect(obscured.length).toBeGreaterThan(0);
    for (const o of obscured) expect(o.location!.publicAccuracyM ?? 0).toBeGreaterThan(1000);
  });

  it("flags the 10,000 result window", () => {
    expect(adaptObservationsPage(resp<RawPaged<RawObservation>>("research-observations")).capped).toBe(true);
    expect(adaptObservationsPage(resp<RawPaged<RawObservation>>("discover-observations")).capped).toBe(false);
  });

  it("species counts count species (leaf taxa) with observation counts per row", () => {
    const p = adaptSpeciesCountsPage(resp<RawPaged<RawSpeciesCount>>("discover-species-counts"));
    expect(p.total.unit).toBe("species");
    expect(p.total.note).toMatch(/leaf taxa/);
    expect(p.items[0]!.observations.unit).toBe("observations");
  });

  it("observers and identifiers carry their units", () => {
    const o = adaptObserversPage(resp<RawPaged<RawObserverCount>>("discover-observers"));
    expect(o.total.unit).toBe("observers");
    expect(o.items[0]!.species.unit).toBe("species");
    const i = adaptIdentifiersPage(resp<RawPaged<RawIdentifierCount>>("discover-identifiers"));
    expect(i.total.unit).toBe("identifiers");
    expect(i.items[0]!.identifications.unit).toBe("identifications");
  });

  it("empty fixture is a real zero-result response", () => {
    const p = adaptObservationsPage(resp<RawPaged<RawObservation>>("empty-observations"));
    expect(p.total.value).toBe(0);
    expect(p.items).toEqual([]);
  });

  it("license labels", () => {
    expect(licenseLabel(null)).toBe("All rights reserved");
    expect(licenseLabel("cc-by-nc")).toBe("CC BY-NC");
  });

  it("picks a taxon by id from a results list", () => {
    expect(pickTaxon(resp<{ results: RawTaxon[] }>("taxa-autocomplete-amphib"), 20978)?.name).toBe("Amphibia");
  });
});

describe("fixture matching is narrow", () => {
  it("matches the recorded example searches only", () => {
    const d: Array<[string, string]> = [["verifiable", "true"], ["place_id", "68542"], ["taxon_id", "47157"], ["month", "3,4,5,6"], ["captive", "false"], ["photos", "true"], ["spam", "false"], ["order_by", "observed_on"], ["order", "desc"], ["per_page", "6"]];
    expect(findFixture("/v2/observations", d)).toBe(ALL_FIXTURES["discover-observations"]);
    expect(findFixture("/v2/observations/species_counts", d)).toBe(ALL_FIXTURES["discover-species-counts"]);
    // Any extra filter, other sort or later page is not recorded (QA-03).
    expect(findFixture("/v2/observations", [...d, ["quality_grade", "research"]])).toBeUndefined();
    expect(findFixture("/v2/observations", [...d, ["page", "2"]])).toBeUndefined();
    expect(findFixture("/v2/observations", d.map(([k, v]) => [k, k === "order" ? "asc" : v] as [string, string]))).toBeUndefined();
    expect(findFixture("/v2/observations", [["taxon_id", "1"]])).toBeUndefined();
    expect(findFixture("/v1/taxa/autocomplete", [["q", "Butt"]])).toBe(ALL_FIXTURES["taxa-autocomplete-butter"]);
    expect(findFixture("/v1/taxa/autocomplete", [["q", "Oak"]])).toBeUndefined();
  });
});
