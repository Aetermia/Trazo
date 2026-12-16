import { createPublicSupabaseClient } from "@/shared/lib/supabase-public";
import type { RouteCardData, RouteDetail, RouteStatsRow, TraceStop } from "./types";
import { listStops, traceByRouteIds, toStopDetail } from "./stop-queries";
import type { RouteType } from "@/shared/types";

export type SortOption = "best_rated" | "recent" | "most_completed" | "shortest";

export interface ExploreFilters {
  type?: RouteType;
  /** Route mode filter (SPEC v2 S10); undefined = all. */
  mode?: "walk" | "drive" | "mixed";
  minMinutes?: number;
  maxMinutes?: number;
  minStops?: number;
  maxStops?: number;
  minRating?: number;
  sort?: SortOption;
  limit?: number;
  page?: number;
}

export const PAGE_SIZE = 20;

const SORT_COLUMNS: Record<SortOption, { column: string; ascending: boolean }> = {
  best_rated: { column: "rating_avg", ascending: false },
  recent: { column: "published_at", ascending: false },
  most_completed: { column: "completions_count", ascending: false },
  shortest: { column: "stay_minutes_total", ascending: true },
};

type FilterCondition = [column: string, op: "eq" | "gte" | "lte", value: number | string];

function conditionsOf(filters: ExploreFilters): FilterCondition[] {
  return [
    ...rangeCondition("mode", filters.mode, "eq"),
    ...rangeCondition("primary_type", filters.type, "eq"),
    ...rangeCondition("stay_minutes_total", filters.minMinutes, "gte"),
    ...rangeCondition("stay_minutes_total", filters.maxMinutes, "lte"),
    ...rangeCondition("stops_count", filters.minStops, "gte"),
    ...rangeCondition("stops_count", filters.maxStops, "lte"),
    ...rangeCondition("rating_avg", filters.minRating, "gte"),
  ];
}

/** "mixed"/undefined mean no filter: the filter matches everything. */
function rangeCondition(
  column: string,
  value: string | number | undefined,
  op: "eq" | "gte" | "lte",
): FilterCondition[] {
  if (value === undefined || value === "mixed") return [];
  return [[column, op, value]];
}


export async function listPublishedRoutes(citySlug: string, filters: ExploreFilters = {}) {
  const supabase = createPublicSupabaseClient();
  const sort = SORT_COLUMNS[filters.sort ?? "best_rated"];
  const base = supabase
    .from("route_stats")
    .select("*")
    .eq("status", "published");
  const limit = filters.limit ?? PAGE_SIZE;
  const from = (Math.max(filters.page ?? 1, 1) - 1) * limit;
  const { data, error } = await applyConditions(base, conditionsOf(filters))
    // Featured routes first (SPEC v2 S10), then the chosen sort.
    .order("is_featured", { ascending: false })
    .order(sort.column, { ascending: sort.ascending, nullsFirst: false })
    .range(from, from + limit - 1);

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


/** Walkthrough loads a published route regardless of city (URL has slug only). */
export async function getWalkthroughRoute(slug: string) {
  const supabase = createPublicSupabaseClient();
  const { data, error } = await supabase
    .from("route_stats")
    .select("*")
    .in("status", ["published", "hidden"])
    .eq("slug", slug)
    .maybeSingle();

  if (error) return { ok: false as const, error: error.message };
  if (!data) return { ok: false as const, error: "not_found" };

  const stops = await listStops(supabase, data.route_id);
  if (!stops.ok) return { ok: false as const, error: stops.error };

  const card = toCard(data, "", []);
  const detail: RouteDetail = {
    ...card,
    description: data.description,
    publishedAt: data.published_at,
    stops: stops.rows.map(toStopDetail),
  };
  return { ok: true as const, route: detail };
}

export async function getRouteBySlug(citySlug: string, slug: string) {
  const supabase = createPublicSupabaseClient();
  const { data, error } = await supabase
    .from("route_stats")
    .select("*")
    .in("status", ["published", "hidden"])
    .eq("slug", slug)
    .maybeSingle();

  if (error) return { ok: false as const, error: error.message };
  if (!data) return { ok: false as const, error: "not_found" };

  const stops = await listStops(supabase, data.route_id);
  if (!stops.ok) return { ok: false as const, error: stops.error };
  const card = toCard(data, citySlug, []);
  const detail: RouteDetail = {
    ...card,
    description: data.description,
    publishedAt: data.published_at,
    stops: stops.rows.map(toStopDetail),
  };
  return { ok: true as const, route: detail };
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
    mode: row.mode ?? "walk",
    version: row.version ?? 1,
    stops,
  };
}

