import { describe, expect, it } from "vitest";
import { classifyFlushError } from "./flush";

describe("classifyFlushError", () => {
  it("drops the item when a stop no longer exists (FK violation)", () => {
    expect(classifyFlushError("23503")).toBe("drop");
  });

  it("keeps retrying on temporary failures", () => {
    expect(classifyFlushError(undefined)).toBe("retry");
    expect(classifyFlushError("NetworkError")).toBe("retry");
    expect(classifyFlushError("42501")).toBe("retry");
  });
});
