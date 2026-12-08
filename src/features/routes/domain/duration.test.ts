import { describe, expect, it } from "vitest";
import {
  calculateTotalMinutes,
  roundToFiveMinutes,
  walkMinutesBetween,
} from "./duration";

describe("roundToFiveMinutes", () => {
  it("rounds to the nearest multiple of five", () => {
    expect(roundToFiveMinutes(143)).toBe(145);
    expect(roundToFiveMinutes(142)).toBe(140);
    expect(roundToFiveMinutes(60)).toBe(60);
  });
});

describe("walkMinutesBetween", () => {
  it("is zero when both points are the same", () => {
    const point = { lat: -37.3217, lng: -59.1386 };
    expect(walkMinutesBetween(point, point)).toBe(0);
  });

  it("applies the 1.3 detour factor at 75 m/min", () => {
    // Δlat = 0.0091° -> Haversine distance 1011.87 m
    const from = { lat: -37.3217, lng: -59.1386 };
    const to = { lat: -37.3126, lng: -59.1386 };
    expect(walkMinutesBetween(from, to)).toBeCloseTo(1011.87 * 1.3 / 75, 1);
  });
});

describe("calculateTotalMinutes", () => {
  it("sums stay minutes plus consecutive walk time", () => {
    const stops = [
      { stayMinutes: 30, lat: -37.3217, lng: -59.1386 },
      { stayMinutes: 45, lat: -37.3126, lng: -59.1386 }, // 1 km walk north
    ];
    const expected = 75 + (1011.87 * 1.3) / 75;
    expect(calculateTotalMinutes(stops)).toBeCloseTo(expected, 1);
  });

  it("is only stay minutes for a single stop", () => {
    expect(calculateTotalMinutes([{ stayMinutes: 40, lat: 0, lng: 0 }])).toBe(40);
  });

  it("is zero without stops", () => {
    expect(calculateTotalMinutes([])).toBe(0);
  });
});
