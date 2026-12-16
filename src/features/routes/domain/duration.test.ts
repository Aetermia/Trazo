import { describe, expect, it } from "vitest";
import {
  calculateTotalMinutes,
  legMinutesBetween,
  roundToFiveMinutes,
  routeModeOf,
  suggestsDrive,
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
    expect(walkMinutesBetween(from, to)).toBeCloseTo((1011.87 * 1.3) / 75, 1);
  });
});

describe("legMinutesBetween", () => {
  const from = { lat: -37.3217, lng: -59.1386 };
  const to = { lat: -37.3126, lng: -59.1386 }; // ~1012 m

  it("walk legs use the detour factor at 75 m/min", () => {
    expect(legMinutesBetween(from, to, "walk")).toBeCloseTo((1011.87 * 1.3) / 75, 1);
  });

  it("drive legs use a fixed urban speed of 400 m/min", () => {
    expect(legMinutesBetween(from, to, "drive")).toBeCloseTo(1011.87 / 400, 1);
  });
});

describe("suggestsDrive", () => {
  it("suggests drive over 1.5 km straight line", () => {
    const near = { lat: -37.3217, lng: -59.1386 };
    const far = { lat: -37.2946, lng: -59.1531 }; // ~3.3 km
    expect(suggestsDrive(near, far)).toBe(true);
    expect(suggestsDrive(near, near)).toBe(false);
  });
});

describe("calculateTotalMinutes", () => {
  it("sums stay minutes plus each leg time in its own mode", () => {
    const stops = [
      { stayMinutes: 30, lat: -37.3217, lng: -59.1386, legMode: "walk" as const },
      { stayMinutes: 45, lat: -37.3126, lng: -59.1386, legMode: "drive" as const }, // 1 km north
    ];
    const expected = 75 + 1011.87 / 400;
    expect(calculateTotalMinutes(stops)).toBeCloseTo(expected, 1);
  });

  it("is only stay minutes for a single stop", () => {
    expect(calculateTotalMinutes([{ stayMinutes: 40, lat: 0, lng: 0, legMode: "walk" }])).toBe(40);
  });

  it("is zero without stops", () => {
    expect(calculateTotalMinutes([])).toBe(0);
  });
});

describe("routeModeOf", () => {
  it("is walk when every leg is walk", () => {
    expect(routeModeOf(["walk", "walk"])).toBe("walk");
  });

  it("is drive when every leg is drive", () => {
    expect(routeModeOf(["drive", "drive"])).toBe("drive");
  });

  it("is mixed when the legs differ", () => {
    expect(routeModeOf(["walk", "drive"])).toBe("mixed");
  });

  it("is walk without legs", () => {
    expect(routeModeOf([])).toBe("walk");
  });
});
