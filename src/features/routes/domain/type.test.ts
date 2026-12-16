import { describe, expect, it } from "vitest";
import type { CategoryGroup } from "@/shared/types";
import { suggestedRouteType } from "./type";

function stopsOf(...groups: CategoryGroup[]) {
  return groups.map((categoryGroup) => ({ categoryGroup }));
}

describe("suggestedRouteType", () => {
  it("suggests the group with most stops (plurality, no threshold)", () => {
    const result = suggestedRouteType(stopsOf("green", "green", "food"));
    expect(result.type).toBe("green");
    expect(result.composition.green).toBeCloseTo(2 / 3, 5);
  });

  it("suggests mixed on a tie", () => {
    const result = suggestedRouteType(stopsOf("green", "green", "food", "food"));
    expect(result.type).toBe("mixed");
  });

  it("suggests the group when all stops share it", () => {
    const result = suggestedRouteType(stopsOf("food", "food"));
    expect(result.type).toBe("food");
  });

  it("suggests mixed without stops", () => {
    const result = suggestedRouteType([]);
    expect(result.type).toBe("mixed");
    expect(result.composition).toEqual({});
  });
});
