import { describe, expect, it } from "vitest";
import { safeNextPath } from "./safe-next";

describe("safeNextPath", () => {
  it("keeps same-site paths", () => {
    expect(safeNextPath("/recorrer/espacios-verdes")).toBe("/recorrer/espacios-verdes");
  });

  it("refuses other sites and garbage", () => {
    expect(safeNextPath("//evil.com")).toBe("/cuenta");
    expect(safeNextPath("https://evil.com")).toBe("/cuenta");
    expect(safeNextPath("/\\evil.com")).toBe("/cuenta");
    expect(safeNextPath(undefined)).toBe("/cuenta");
  });
});
