import { describe, expect, it } from "vitest";
import type { CategoryGroup } from "@/shared/types";
import { deriveRouteType } from "./type";

function stopsOf(...groups: CategoryGroup[]) {
  return groups.map((categoryGroup) => ({ categoryGroup }));
}

describe("deriveRouteType", () => {
  it("returns the dominant group at exactly 70%", () => {
    const result = deriveRouteType(stopsOf("green", "green", "green", "green", "green", "green", "green", "food", "food", "food"));
    expect(result.type).toBe("green");
    expect(result.composition.green).toBeCloseTo(0.7, 5);
  });

  it("returns mixed just below the threshold (69.2% = 9/13)", () => {
    const result = deriveRouteType(
      stopsOf("green", "green", "green", "green", "green", "green", "green", "green", "green", "food", "food", "food", "food"),
    );
    expect(result.type).toBe("mixed");
    expect(result.composition.green).toBeCloseTo(9 / 13, 5);
  });

  it("returns mixed when no group reaches 70%", () => {
    const result = deriveRouteType(stopsOf("green", "green", "food", "food", "culture"));
    expect(result.type).toBe("mixed");
  });

  it("returns the group when all stops share it", () => {
    const result = deriveRouteType(stopsOf("food", "food"));
    expect(result.type).toBe("food");
  });

  it("returns the group just above the threshold (80%)", () => {
    const result = deriveRouteType(stopsOf("green", "green", "green", "green", "food"));
    expect(result.type).toBe("green");
  });

  it("returns mixed without stops", () => {
    const result = deriveRouteType([]);
    expect(result.type).toBe("mixed");
    expect(result.composition).toEqual({});
  });
});
