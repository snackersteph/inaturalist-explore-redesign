import { describe, expect, it } from "vitest";
import type { Observation } from "../../../api/types";
import { sortPage } from "./tables";

const o = (id: number, name?: string, rankLevel?: number) => ({ id, taxon: name ? { name, rankLevel } : null }) as unknown as Observation;
const ids = (xs: Observation[]) => xs.map((x) => x.id);

describe("sortPage", () => {
  const page = [o(1, "Zonotrichia", 10), o(2), o(3, "acer", 20), o(4, "Bombus", 10)];
  it("keeps API order with no sort", () => expect(ids(sortPage(page, null))).toEqual([1, 2, 3, 4]));
  it("sorts names case-insensitively, unidentified last", () => {
    expect(ids(sortPage(page, { key: "name", dir: "asc" }))).toEqual([3, 4, 1, 2]);
    expect(ids(sortPage(page, { key: "name", dir: "desc" }))).toEqual([1, 4, 3, 2]);
  });
  it("ties keep date (API) order", () => {
    const dup = [o(1, "Bombus"), o(2, "bombus"), o(3, "Acer")];
    expect(ids(sortPage(dup, { key: "name", dir: "asc" }))).toEqual([3, 1, 2]);
  });
});
