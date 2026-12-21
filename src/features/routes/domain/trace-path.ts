import type { RouteStopDetail } from "../types";

/**
 * Trace helpers shared by the RouteTrace SVG, the story and the OG image:
 * project stop coordinates onto a canvas keeping the real proportions (one
 * scale for both axes, longitude corrected by latitude) and centered, so the
 * drawing matches the map instead of stretching to fill the box.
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

export interface TracePoint {
  x: number;
  y: number;
}

type Coords = Pick<RouteStopDetail, "placeLat" | "placeLng">;

const MIN_SPAN = 0.0005;

export function projectStops(stops: Coords[], { width, height, pad = 40 }: TraceCanvas): TracePoint[] {
  if (stops.length === 0) return [];
  const midLat = stops.reduce((sum, s) => sum + s.placeLat, 0) / stops.length;
  const kx = Math.cos((midLat * Math.PI) / 180);
  const xs = stops.map((s) => s.placeLng * kx);
  const ys = stops.map((s) => s.placeLat);
  const [minX, minY] = [Math.min(...xs), Math.min(...ys)];
  const spanX = Math.max(Math.max(...xs) - minX, MIN_SPAN);
  const spanY = Math.max(Math.max(...ys) - minY, MIN_SPAN);
  const scale = Math.min((width - pad * 2) / spanX, (height - pad * 2) / spanY);
  const offsetX = (width - spanX * scale) / 2;
  const offsetY = (height - spanY * scale) / 2;
  return stops.map((_, i) => ({
    x: Math.round((offsetX + (xs[i] - minX) * scale) * 10) / 10,
    y: Math.round((height - offsetY - (ys[i] - minY) * scale) * 10) / 10,
  }));
}

export function tracePathOf(stops: Coords[], canvas: TraceCanvas): TraceData {
  const points = projectStops(stops, canvas);
  const d = points.map((p, i) => `${i === 0 ? "M" : "L"}${p.x},${p.y}`).join(" ");
  return { d, count: stops.length };
}

export function lastPointOf(d: string): TracePoint {
  return pointOf(d.split(" ").pop() ?? "");
}

export function firstPointOf(d: string): TracePoint {
  return pointOf(d.split(" ")[0] ?? "");
}

function pointOf(token: string): TracePoint {
  const [x, y] = token.slice(1).split(",").map(Number);
  return { x: x || 0, y: y || 0 };
}
