import type { RouteStopDetail } from "../types";

/**
 * Story/OG trace path helpers: normalize stop coordinates into a polyline
 * path over a fixed canvas (S9 identity motif, shared by both images).
 */
export interface TraceData {
  d: string;
  count: number;
}

export interface TraceCanvas {
  width: number;
  height: number;
  pad?: number;
}

export function tracePathOf(
  stops: Pick<RouteStopDetail, "placeLat" | "placeLng">[],
  { width, height, pad = 40 }: TraceCanvas,
): TraceData {
  if (stops.length === 0) return { d: "", count: 0 };
  const lats = stops.map((s) => s.placeLat);
  const lngs = stops.map((s) => s.placeLng);
  const minLat = Math.min(...lats);
  const minLng = Math.min(...lngs);
  const spanLat = Math.max(Math.max(...lats) - minLat, 0.0001);
  const spanLng = Math.max(Math.max(...lngs) - minLng, 0.0001);
  const d = stops
    .map((s, i) => {
      const x = pad + ((s.placeLng - minLng) / spanLng) * (width - pad * 2);
      const y = height - pad - ((s.placeLat - minLat) / spanLat) * (height - pad * 2);
      return `${i === 0 ? "M" : "L"}${Math.round(x)},${Math.round(y)}`;
    })
    .join(" ");
  return { d, count: stops.length };
}

export function lastPointOf(d: string): { x: number; y: number } {
  const last = d.split(" ").pop() ?? "";
  const [x, y] = last.slice(1).split(",").map(Number);
  return { x: x || 0, y: y || 0 };
}
