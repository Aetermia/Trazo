import { DRIVE_SPEED_M_PER_MIN, WALK_DETOUR_FACTOR, WALK_SPEED_M_PER_MIN } from "@/shared/config";
import type { LatLng } from "@/shared/types";

const EARTH_RADIUS_M = 6_371_000;

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

/** Great-circle distance in meters between two coordinates (Haversine). */
export function distanceMeters(from: LatLng, to: LatLng): number {
  const dLat = toRadians(to.lat - from.lat);
  const dLng = toRadians(to.lng - from.lng);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(from.lat)) *
      Math.cos(toRadians(to.lat)) *
      Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(a));
}

/** Human distance for cards and labels: meters under 1 km, else one decimal km. */
export function formatDistance(meters: number): string {
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toLocaleString("es-AR", { maximumFractionDigits: 1 })} km`;
}

export interface TimedStop extends LatLng {
  stayMinutes: number;
  /** Mode to REACH this stop; the first stop's leg is ignored. */
  legMode: "walk" | "drive";
}

/** Time in minutes for one leg, in its own mode (SPEC v2 section 2.5). */
export function legMinutesBetween(from: LatLng, to: LatLng, mode: "walk" | "drive"): number {
  if (mode === "drive") return distanceMeters(from, to) / DRIVE_SPEED_M_PER_MIN;
  return (distanceMeters(from, to) * WALK_DETOUR_FACTOR) / WALK_SPEED_M_PER_MIN;
}

/** Stay minutes plus each leg in its own mode, unrounded. */
export function calculateTotalMinutes(stops: TimedStop[]): number {
  let total = 0;
  for (const [index, stop] of stops.entries()) {
    total += stop.stayMinutes;
    const next = stops[index + 1];
    if (next) total += legMinutesBetween(stop, next, next.legMode);
  }
  return total;
}

/** "≈ 2 h 45 min" body: rounded to 5 minutes for display (SPEC section 2.5). */
export function formatMinutes(total: number): string {
  const rounded = total > 0 ? Math.max(Math.round(total / 5) * 5, 5) : 0;
  const hours = Math.floor(rounded / 60);
  const minutes = rounded % 60;
  if (hours === 0) return `${minutes} min`;
  return minutes === 0 ? `${hours} h` : `${hours} h ${minutes} min`;
}
