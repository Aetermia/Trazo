import { describe, expect, it } from "vitest";
import { calculateTotalMinutes, formatDistance, formatMinutes } from "./geo";

describe("formatMinutes", () => {
  it("rounds to five minutes", () => {
    expect(formatMinutes(164)).toBe("2 h 45 min");
    expect(formatMinutes(33)).toBe("35 min");
    expect(formatMinutes(120)).toBe("2 h");
  });

  it("never shows zero for a real duration", () => {
    expect(formatMinutes(1)).toBe("5 min");
    expect(formatMinutes(0)).toBe("0 min");
  });
});

describe("formatDistance", () => {
  it("uses meters below 1 km and a decimal comma above", () => {
    expect(formatDistance(426.4)).toBe("426 m");
    expect(formatDistance(4600)).toBe("4,6 km");
  });
});

describe("calculateTotalMinutes", () => {
  it("drives faster than it walks", () => {
    const a = { lat: -37.32, lng: -59.13, stayMinutes: 10, legMode: "walk" as const };
    const walk = calculateTotalMinutes([a, { lat: -37.29, lng: -59.15, stayMinutes: 10, legMode: "walk" }]);
    const drive = calculateTotalMinutes([a, { lat: -37.29, lng: -59.15, stayMinutes: 10, legMode: "drive" }]);
    expect(drive).toBeLessThan(walk);
  });
});
