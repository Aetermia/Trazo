import { describe, expect, it } from "vitest";
import { validProgressIds } from "./progress-ids";

describe("validProgressIds", () => {
  it("keeps only ids that still exist in the route", () => {
    const marked = validProgressIds(new Set(["a", "b", "ghost"]), ["a", "b", "c"]);
    expect([...marked]).toEqual(["a", "b"]);
  });

  it("handles progress for routes whose stops were all regenerated", () => {
    const liked = validProgressIds(new Set(["old-1", "old-2"]), ["new-1"]);
    expect([...liked]).toEqual([]);
  });
});
