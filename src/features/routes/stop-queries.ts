import type { SupabaseClient } from "@supabase/supabase-js";
import type { LegMode } from "@/shared/types";
import type { RouteStopDetail, StopRow, TraceStop } from "./types";

interface TraceRow {
  route_id: string;
  position: number;
  stay_minutes: number;
  leg_mode: LegMode;
  places: { lat: number; lng: number };
}

/** Stop coordinates, stay and leg mode per route: trace + duration of cards. */
export async function traceByRouteIds(
  supabase: SupabaseClient,
  routeIds: string[],
): Promise<Map<string, TraceStop[]>> {
  if (routeIds.length === 0) return new Map();

  const { data, error } = await supabase
    .from("route_stops")
    .select("route_id, position, stay_minutes, leg_mode, places!inner(lat, lng)")
    .in("route_id", routeIds)
    .order("position", { ascending: true });

  if (error || !data) return new Map();

  const byRoute = new Map<string, TraceStop[]>();
  for (const row of data as unknown as TraceRow[]) {
    const list = byRoute.get(row.route_id) ?? [];
    list.push({
      position: row.position,
      lat: row.places.lat,
      lng: row.places.lng,
      stayMinutes: row.stay_minutes,
      legMode: row.leg_mode,
    });
    byRoute.set(row.route_id, list);
  }
  return byRoute;
}

export async function listStops(supabase: SupabaseClient, routeId: string) {
  const { data, error } = await supabase
    .from("route_stops")
    .select(`
      id, position, stay_minutes, leg_mode, note, place_id,
      places!inner(name, lat, lng, osm_category, category_group, address, opening_hours)
    `)
    .eq("route_id", routeId)
    .order("position", { ascending: true });

  if (error) return { ok: false as const, error: error.message };
  return { ok: true as const, rows: data as unknown as StopRow[] };
}

export function toStopDetail(stop: StopRow): RouteStopDetail {
  return {
    stopId: stop.id,
    placeId: stop.place_id,
    position: stop.position,
    stayMinutes: stop.stay_minutes,
    legMode: stop.leg_mode,
    note: stop.note,
    placeName: stop.places.name,
    placeLat: stop.places.lat,
    placeLng: stop.places.lng,
    placeCategory: stop.places.osm_category,
    categoryGroup: stop.places.category_group,
    address: stop.places.address,
    openingHours: stop.places.opening_hours,
  };
}

export function detailToTrace(stops: RouteStopDetail[]): TraceStop[] {
  return stops.map((stop) => ({
    position: stop.position,
    lat: stop.placeLat,
    lng: stop.placeLng,
    stayMinutes: stop.stayMinutes,
    legMode: stop.legMode,
  }));
}
