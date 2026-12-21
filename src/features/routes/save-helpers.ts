import type { createSsrClient } from "@/shared/lib/supabase-server";
import { travelMinutes } from "./domain";
import type { RouteInput } from "./route-input";

type SupabaseServer = Awaited<ReturnType<typeof createSsrClient>>;

/** Leg minutes (walk/drive per leg) from the places' coordinates. */
export async function travelMinutesOf(supabase: SupabaseServer, stops: RouteInput["stops"]): Promise<number> {
  if (stops.length < 2) return 0;
  const { data } = await supabase
    .from("places")
    .select("id, lat, lng")
    .in("id", stops.map((stop) => stop.placeId));
  const coords = new Map((data ?? []).map((row) => [row.id, row]));
  const withCoords = stops.flatMap((stop) => {
    const place = coords.get(stop.placeId);
    return place ? [{ stayMinutes: stop.stayMinutes, lat: place.lat, lng: place.lng, legMode: stop.legMode ?? "walk" }] : [];
  });
  return Math.round(travelMinutes(withCoords));
}
