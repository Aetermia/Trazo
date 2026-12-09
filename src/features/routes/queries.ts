import { createPublicSupabaseClient } from "@/shared/lib/supabase";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { RouteCardData, RouteDetail, RouteStatsRow, RouteStopDetail, StopRow, TraceStop } from "./types";
import type { RouteType } from "@/shared/types";

export type SortOption = "best_rated" | "recent" | "most_completed" | "shortest";

export interface ExploreFilters {
  type?: RouteType;
  minMinutes?: number;
  maxMinutes?: number;
  minStops?: number;
  maxStops?: number;
  minRating?: number;
  sort?: SortOption;
  limit?: number;
}

const SORT_COLUMNS: Record<SortOption, { column: string; ascending: boolean }> = {
  best_rated: { column: "rating_avg", ascending: false },
  recent: { column: "published_at", ascending: false },
  most_completed: { column: "completions_count", ascending: false },
  shortest: { column: "stay_minutes_total", ascending: true },
};

type FilterCondition = [column: string, op: "eq" | "gte" | "lte", value: number | string];

function conditionsOf(filters: ExploreFilters): FilterCondition[] {
  const conditions: FilterCondition[] = [];
  if (filters.type && filters.type !== "mixed") conditions.push(["primary_type", "eq", filters.type]);
  if (filters.minMinutes !== undefined) conditions.push(["stay_minutes_total", "gte", filters.minMinutes]);
  if (filters.maxMinutes !== undefined) conditions.push(["stay_minutes_total", "lte", filters.maxMinutes]);
  if (filters.minStops !== undefined) conditions.push(["stops_count", "gte", filters.minStops]);
  if (filters.maxStops !== undefined) conditions.push(["stops_count", "lte", filters.maxStops]);
  if (filters.minRating !== undefined) conditions.push(["rating_avg", "gte", filters.minRating]);
  return conditions;
}


export async function listPublishedRoutes(citySlug: string, filters: ExploreFilters = {}) {
  const supabase = createPublicSupabaseClient();
  const sort = SORT_COLUMNS[filters.sort ?? "best_rated"];
  const base = supabase
    .from("route_stats")
    .select("*")
    .eq("status", "published");
  const { data, error } = await applyConditions(base, conditionsOf(filters))
    .order(sort.column, { ascending: sort.ascending, nullsFirst: false })
    .limit(filters.limit ?? 20);

  if (error) return { ok: false as const, error: error.message };
  return { ok: true as const, routes: await toCards(data, citySlug) };
}

function applyConditions<Q>(query: Q, conditions: FilterCondition[]): Q {
  const eq = (column: string, value: string | number) => (query as unknown as QueryLike).eq(column, value);
  const gte = (column: string, value: string | number) => (query as unknown as QueryLike).gte(column, value);
  const lte = (column: string, value: string | number) => (query as unknown as QueryLike).lte(column, value);
  const apply: Record<string, (column: string, value: string | number) => Q> = {
    eq: (c, v) => eq(c, v) as Q,
    gte: (c, v) => gte(c, v) as Q,
    lte: (c, v) => lte(c, v) as Q,
  };
  let result = query;
  for (const [column, op, value] of conditions) {
    result = apply[op](column, value);
  }
  return result;
}

interface QueryLike {
  eq(column: string, value: unknown): unknown;
  gte(column: string, value: unknown): unknown;
  lte(column: string, value: unknown): unknown;
}

async function toCards(rows: RouteStatsRow[], citySlug: string) {
  const supabase = createPublicSupabaseClient();
  const traces = await traceByRouteIds(supabase, rows.map((row) => row.route_id));
  return rows.map((row) => ({
    ...toCard(row, citySlug, traces.get(row.route_id) ?? []),
  }));
}

interface TraceRow {
  route_id: string;
  position: number;
  places: { lat: number; lng: number };
}

/** Minimal stop coordinates for the RouteTrace of listing cards. */
async function traceByRouteIds(
  supabase: SupabaseClient,
  routeIds: string[],
): Promise<Map<string, TraceStop[]>> {
  if (routeIds.length === 0) return new Map();

  const { data, error } = await supabase
    .from("route_stops")
    .select("route_id, position, places!inner(lat, lng)")
    .in("route_id", routeIds)
    .order("position", { ascending: true });

  if (error || !data) return new Map();

  const byRoute = new Map<string, TraceStop[]>();
  for (const row of data as unknown as TraceRow[]) {
    const list = byRoute.get(row.route_id) ?? [];
    list.push({ position: row.position, lat: row.places.lat, lng: row.places.lng });
    byRoute.set(row.route_id, list);
  }
  return byRoute;
}

export async function getRouteBySlug(citySlug: string, slug: string) {
  const supabase = createPublicSupabaseClient();
  const { data, error } = await supabase
    .from("route_stats")
    .select("*")
    .eq("status", "published")
    
    .eq("slug", slug)
    .maybeSingle();

  if (error) return { ok: false as const, error: error.message };
  if (!data) return { ok: false as const, error: "not_found" };

  const stops = await listStops(supabase, data.route_id);
  if (!stops.ok) return stops;
  const card = toCard(data, citySlug, []);
  const detail: RouteDetail = {
    ...card,
    description: data.description,
    publishedAt: data.published_at,
    stops: stops.rows.map(toStopDetail),
  };
  return { ok: true as const, route: detail };
}

async function listStops(supabase: SupabaseClient, routeId: string) {
  const { data, error } = await supabase
    .from("route_stops")
    .select(`
      id, position, stay_minutes, note,
      places!inner(name, lat, lng, osm_category, category_group, address, opening_hours)
    `)
    .eq("route_id", routeId)
    .order("position", { ascending: true });

  if (error) return { ok: false as const, error: error.message };
  return { ok: true as const, rows: data as unknown as StopRow[] };
}

function toCard(row: RouteStatsRow, citySlug: string, stops: TraceStop[]): RouteCardData {
  return {
    routeId: row.route_id,
    citySlug: citySlug,
    slug: row.slug,
    title: row.title,
    stopsCount: row.stops_count ?? 0,
    totalMinutes: (row.stay_minutes_total ?? 0) + (row.walk_minutes_total ?? 0),
    ratingAvg: row.rating_avg,
    ratingCount: row.rating_count ?? 0,
    primaryType: row.primary_type,
    stops,
  };
}

function toStopDetail(stop: StopRow): RouteStopDetail {
  return {
    stopId: stop.id,
    position: stop.position,
    stayMinutes: stop.stay_minutes,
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
