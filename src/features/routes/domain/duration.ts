import {
  DRIVE_SUGGESTION_THRESHOLD_M,
  DRIVE_SPEED_M_PER_MIN,
  WALK_DETOUR_FACTOR,
  WALK_SPEED_M_PER_MIN,
} from "@/shared/config";
import { distanceMeters } from "@/shared/lib/geo";
import type { LatLng, LegMode, RouteMode } from "@/shared/types";

export interface StopWithCoords {
  stayMinutes: number;
  lat: number;
  lng: number;
  /** Mode to REACH this stop; the first stop's leg is ignored. */
  legMode: LegMode;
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

/** Time in minutes for one leg, in its own mode (SPEC v2 section 2.5). */
export function legMinutesBetween(from: LatLng, to: LatLng, mode: LegMode): number {
  if (mode === "drive") {
    return distanceMeters(from, to) / DRIVE_SPEED_M_PER_MIN;
  }
  return walkMinutesBetween(from, to);
}

/** Legs longer than the threshold suggest driving (SPEC v2 section 2.3). */
export function suggestsDrive(from: LatLng, to: LatLng): boolean {
  return distanceMeters(from, to) > DRIVE_SUGGESTION_THRESHOLD_M;
}

/**
 * Total duration in raw minutes: stay minutes plus each leg in its own mode.
 * Not rounded; callers round for display.
 */
export function calculateTotalMinutes(stops: StopWithCoords[]): number {
  let total = 0;
  for (const [index, stop] of stops.entries()) {
    total += stop.stayMinutes;
    const next = stops[index + 1];
    if (next) {
      total += legMinutesBetween(
        { lat: stop.lat, lng: stop.lng },
        { lat: next.lat, lng: next.lng },
        next.legMode,
      );
    }
  }
  return total;
}

/** Route mode from its legs: walk/drive when uniform, mixed otherwise. */
export function routeModeOf(legModes: LegMode[]): RouteMode {
  const unique = new Set(legModes);
  if (unique.size === 1 && legModes.length > 0) {
    return legModes[0] === "drive" ? "drive" : "walk";
  }
  return legModes.length === 0 ? "walk" : "mixed";
}
