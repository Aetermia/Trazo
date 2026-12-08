import { describe, expect, it } from "vitest";
import { canRank } from "./ranking";

describe("canRank", () => {
  it("requires at least 5 ratings", () => {
    expect(canRank({ ratingAvg: 4.5, ratingCount: 5 })).toBe(true);
    expect(canRank({ ratingAvg: 4.5, ratingCount: 4 })).toBe(false);
  });

  it("requires an average", () => {
    expect(canRank({ ratingAvg: null, ratingCount: 10 })).toBe(false);
  });
});
