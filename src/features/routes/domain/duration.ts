import {
  WALK_DETOUR_FACTOR,
  WALK_SPEED_M_PER_MIN,
} from "@/shared/config";
import { distanceMeters } from "@/shared/lib/geo";
import type { LatLng } from "@/shared/types";

export interface StopWithCoords {
  stayMinutes: number;
  lat: number;
  lng: number;
}

/** Round to the nearest 5 minutes, as the SPEC requires for display. */
export function roundToFiveMinutes(minutes: number): number {
  return Math.round(minutes / 5) * 5;
}

/** Walk time in minutes between two stops with the detour factor applied. */
export function walkMinutesBetween(from: LatLng, to: LatLng): number {
  const distance = distanceMeters(from, to) * WALK_DETOUR_FACTOR;
  return distance / WALK_SPEED_M_PER_MIN;
}

/**
 * Total duration in raw minutes: sum of stay minutes plus walk time between
 * consecutive stops (SPEC section 2.5). Not rounded.
 */
export function calculateTotalMinutes(stops: StopWithCoords[]): number {
  let total = 0;
  for (const [index, stop] of stops.entries()) {
    total += stop.stayMinutes;
    const next = stops[index + 1];
    if (next) {
      total += walkMinutesBetween(
        { lat: stop.lat, lng: stop.lng },
        { lat: next.lat, lng: next.lng },
      );
    }
  }
  return total;
}
