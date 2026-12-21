import { calculateTotalMinutes } from "./domain";
import type { TraceStop } from "./types";

/**
 * Total minutes of a route, the same number on every screen: stay minutes
 * plus every leg in its own mode (SPEC v2 2.5). Falls back to the stored
 * totals only when the stops are not loaded.
 */
export function routeTotalMinutes(
  stops: TraceStop[],
  stored: { stay: number | null; travel: number | null },
): number {
  if (stops.length > 0) {
    return calculateTotalMinutes(
      stops.map((stop) => ({ stayMinutes: stop.stayMinutes, lat: stop.lat, lng: stop.lng, legMode: stop.legMode })),
    );
  }
  return (stored.stay ?? 0) + (stored.travel ?? 0);
}
