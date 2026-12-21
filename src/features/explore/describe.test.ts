import { describe, expect, it } from "vitest";
import { creditText } from "./describe";

const photo = (attribution: string, licenseLabel: string, licenseCode: string | null) =>
  ({ id: 1, squareUrl: "", smallUrl: "", mediumUrl: "", largeUrl: "", attribution, licenseLabel, licenseCode });

describe("creditText (QA-05)", () => {
  it("keeps iNaturalist's attribution when it already names the license", () => {
    expect(creditText(photo("(c) S Z, all rights reserved", "All rights reserved", null))).toBe("(c) S Z, all rights reserved");
    expect(creditText(photo("(c) A, some rights reserved (CC BY-NC)", "CC BY-NC", "cc-by-nc"))).toBe("(c) A, some rights reserved (CC BY-NC)");
  });
  it("adds the license when the attribution lacks it", () => {
    expect(creditText(photo("(c) A", "CC BY", "cc-by"))).toBe("(c) A · CC BY");
  });
});
