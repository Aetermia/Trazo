import { describe, expect, it } from "vitest";
import { firstPointOf, lastPointOf, projectStops, tracePathOf } from "./trace-path";

const canvas = { width: 300, height: 160, pad: 20 };

describe("projectStops", () => {
  it("keeps proportions: a north-south line stays vertical", () => {
    const points = projectStops(
      [
        { placeLat: -37.33, placeLng: -59.14 },
        { placeLat: -37.31, placeLng: -59.14 },
      ],
      canvas,
    );
    expect(points[0].x).toBe(points[1].x);
    expect(points[0].y).toBeGreaterThan(points[1].y);
  });

  it("stays inside the canvas padding", () => {
    const points = projectStops(
      [
        { placeLat: -37.3, placeLng: -59.2 },
        { placeLat: -37.4, placeLng: -59.0 },
        { placeLat: -37.35, placeLng: -59.1 },
      ],
      canvas,
    );
    for (const p of points) {
      expect(p.x).toBeGreaterThanOrEqual(20);
      expect(p.x).toBeLessThanOrEqual(280);
      expect(p.y).toBeGreaterThanOrEqual(20);
      expect(p.y).toBeLessThanOrEqual(140);
    }
  });

  it("returns no points for no stops", () => {
    expect(projectStops([], canvas)).toEqual([]);
  });
});

describe("tracePathOf", () => {
  it("exposes the first and last points of the path", () => {
    const trace = tracePathOf(
      [
        { placeLat: -37.33, placeLng: -59.15 },
        { placeLat: -37.31, placeLng: -59.13 },
      ],
      canvas,
    );
    expect(trace.count).toBe(2);
    expect(firstPointOf(trace.d).y).toBeGreaterThan(lastPointOf(trace.d).y);
  });
});
