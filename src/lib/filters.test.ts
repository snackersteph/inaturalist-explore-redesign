import { describe, expect, it } from "vitest";
import { DEFAULT_FILTERS, type SearchFilters } from "../api/types";
import {
  buildExportUrl,
  buildIdentifyUrl,
  filtersFromUrl,
  filtersToApiParams,
  filtersToUrlSearch,
  filtersKey,
} from "./filters";

// Live Identify links, recorded from Filters → Identify on https://www.inaturalist.org/observations
// on 2026-12-21 (see docs/audit.md §B.6). Kept verbatim.
const LIVE = {
  // Case 1: /observations?place_id=68542&taxon_id=47157&month=3,4,5,6&captive=false&photos=true
  discover:
    "https://www.inaturalist.org/observations/identify?verifiable=true&page=1&spam=false&place_id=68542&taxon_id=47157&month%5B%5D=3&month%5B%5D=4&month%5B%5D=5&month%5B%5D=6&captive=false&photos=true&user_id=&project_id=&swlng=&swlat=&nelng=&nelat=&lat=&lng=&radius=",
  // Case 2: /observations?taxon_id=20978&place_id=14&d1=2020-01-01&d2=2025-12-31&quality_grade=research&captive=false&photos=true,
  // then "Redo search in map" (place replaced by the map bounds).
  bounds:
    "https://www.inaturalist.org/observations/identify?verifiable=true&page=1&spam=false&taxon_id=20978&place_id=any&d1=2020-01-01&d2=2025-12-31&quality_grade=research&captive=false&photos=true&user_id=&project_id=&swlng=-140.70470716338605&swlat=27.27080852899802&nelng=-86.52013685088605&nelat=46.42011239317238&lat=&lng=&radius=",
  // Case 3: /observations?lat=37.75&lng=-119.59&radius=20&iconic_taxa=Insecta&quality_grade=needs_id&sounds=true&view=species
  circle:
    "https://www.inaturalist.org/observations/identify?verifiable=true&page=1&spam=false&lat=37.75&lng=-119.59&radius=20&iconic_taxa%5B%5D=Insecta&quality_grade=needs_id&sounds=true&place_id=any&user_id=&project_id=",
};

/** Same parameters and values, ignoring order. */
function paramMultiset(url: string): string[] {
  return url
    .split("?")[1]!
    .split("&")
    .map((kv) => decodeURIComponent(kv))
    .sort();
}

describe("buildIdentifyUrl reproduces the live Identify link", () => {
  it("case 1: taxon + place + months + wild + photos (exact string)", () => {
    const f = filtersFromUrl("?place_id=68542&taxon_id=47157&month=3,4,5,6&captive=false&photos=true");
    expect(buildIdentifyUrl(f)).toBe(LIVE.discover);
  });

  it("case 2: map bounds replace the place (same params; live puts place_id=any in a different position)", () => {
    const f = filtersFromUrl(
      "?captive=false&d1=2020-01-01&d2=2025-12-31&nelat=46.42011239317238&nelng=-86.52013685088605&photos=true&quality_grade=research&subview=map&swlat=27.27080852899802&swlng=-140.70470716338605&taxon_id=20978",
    );
    expect(paramMultiset(buildIdentifyUrl(f))).toEqual(paramMultiset(LIVE.bounds));
  });

  it("case 3: circle + iconic taxa + needs ID + sounds (exact string, view param dropped)", () => {
    const f = filtersFromUrl("?lat=37.75&lng=-119.59&radius=20&iconic_taxa=Insecta&quality_grade=needs_id&sounds=true&view=species");
    expect(buildIdentifyUrl(f)).toBe(LIVE.circle);
  });

  it("export link carries the same params to /observations/export", () => {
    const f = filtersFromUrl("?place_id=68542&taxon_id=47157&month=3,4,5,6&captive=false&photos=true");
    expect(buildExportUrl(f)).toBe(LIVE.discover.replace("/observations/identify?", "/observations/export?"));
  });
});

describe("URL <-> filters round trip", () => {
  const cases: string[] = [
    "",
    "?place_id=68542&taxon_id=47157&month=3,4,5,6&captive=false&photos=true",
    "?taxon_id=20978&place_id=14&d1=2020-01-01&d2=2025-12-31&quality_grade=research&captive=false&photos=true",
    "?swlng=-140.7&swlat=27.27&nelng=-86.52&nelat=46.42&taxon_id=20978",
    "?lat=37.75&lng=-119.59&radius=20&iconic_taxa=Insecta,Aves&quality_grade=needs_id&sounds=true",
    "?on=2025-05-01&captive=true&verifiable=any",
    "?taxon_id=3&hrank=genus&lrank=species&native=true&threatened=true&user_id=someone&project_id=x&license=cc-by&photo_license=cc0&q=nest&order_by=observed_on&order=asc",
  ];
  for (const search of cases) {
    it(`round-trips ${search || "(empty)"}`, () => {
      const f = filtersFromUrl(search);
      const again = filtersFromUrl(filtersToUrlSearch(f));
      expect(again).toEqual(f);
      expect(filtersToUrlSearch(again)).toBe(filtersToUrlSearch(f));
    });
  }

  it("treats place and custom geometry as mutually exclusive (custom geometry wins, as on live)", () => {
    const f = filtersFromUrl("?place_id=14&swlng=-1&swlat=-1&nelng=1&nelat=1");
    expect(f.placeId).toBeUndefined();
    expect(f.bounds).toEqual({ swlat: -1, swlng: -1, nelat: 1, nelng: 1 });
  });

  it("reads live-style array params (month[]=3)", () => {
    const f = filtersFromUrl("?month%5B%5D=3&month%5B%5D=4");
    expect(f.date).toEqual({ kind: "months", months: [3, 4] });
  });

  it("ignores junk values", () => {
    const f = filtersFromUrl("?taxon_id=abc&month=13,0&quality_grade=great&d1=yesterday");
    expect(f).toEqual({ ...DEFAULT_FILTERS });
  });
});

describe("API params", () => {
  it("default search matches live first load (verifiable=true, spam=false)", () => {
    expect(filtersToApiParams({ ...DEFAULT_FILTERS })).toEqual([
      ["verifiable", "true"],
      ["spam", "false"],
    ]);
  });

  it("produces equal keys for equal filters", () => {
    const a: SearchFilters = filtersFromUrl("?taxon_id=1&place_id=2");
    const b: SearchFilters = filtersFromUrl("?place_id=2&taxon_id=1");
    expect(filtersKey(a)).toBe(filtersKey(b));
  });
});
