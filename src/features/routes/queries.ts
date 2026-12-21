import { createPublicSupabaseClient } from "@/shared/lib/supabase-public";
import type { RouteCardData, RouteDetail, RouteStatsRow, TraceStop } from "./types";
import { detailToTrace, listStops, traceByRouteIds, toStopDetail } from "./stop-queries";
import { citySlugById, getCityBySlug } from "./city-queries";
import { routeTotalMinutes } from "./route-totals";
import { applyConditions, conditionsOf } from "./filters";
import type { RouteStatus, RouteType } from "@/shared/types";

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

/** Published routes of ONE city; unknown cities are not found (no 200 with Tandil). */
export async function listPublishedRoutes(citySlug: string, filters: ExploreFilters = {}) {
  const city = await getCityBySlug(citySlug);
  if (!city) return { ok: false as const, error: "not_found" };
  const supabase = createPublicSupabaseClient();
  const sort = SORT_COLUMNS[filters.sort ?? "best_rated"];
  const base = supabase.from("route_stats").select("*").eq("status", "published").eq("city_id", city.id);
  const limit = filters.limit ?? PAGE_SIZE;
  const from = (Math.max(filters.page ?? 1, 1) - 1) * limit;
  const { data, error } = await applyConditions(base, conditionsOf(filters))
    // Featured routes first (SPEC v2 S10), then the chosen sort.
    .order("is_featured", { ascending: false })
    .order(sort.column, { ascending: sort.ascending, nullsFirst: false })
    .range(from, from + limit - 1);

  if (error) return { ok: false as const, error: error.message };
  return { ok: true as const, city, routes: await toCards(data as RouteStatsRow[], city.slug) };
}

async function toCards(rows: RouteStatsRow[], citySlug: string): Promise<RouteCardData[]> {
  const supabase = createPublicSupabaseClient();
  const traces = await traceByRouteIds(supabase, rows.map((row) => row.route_id));
  return rows.map((row) => toCard(row, citySlug, traces.get(row.route_id) ?? []));
}

/** Walkthrough loads a public route by slug and resolves its city for links. */
export async function getWalkthroughRoute(slug: string) {
  const row = await publicRouteRow(slug);
  if (!row.ok) return row;
  return loadDetail(row.data, await citySlugById(row.data.city_id));
}

/** Detail page: the route must belong to the city in the URL. */
export async function getRouteBySlug(citySlug: string, slug: string) {
  const [city, row] = await Promise.all([getCityBySlug(citySlug), publicRouteRow(slug)]);
  if (!row.ok) return row;
  if (!city || row.data.city_id !== city.id) return { ok: false as const, error: "not_found" };
  return loadDetail(row.data, city.slug);
}

async function publicRouteRow(slug: string) {
  const supabase = createPublicSupabaseClient();
  const { data, error } = await supabase
    .from("route_stats")
    .select("*")
    .in("status", ["published", "hidden"])
    .eq("slug", slug)
    .limit(1)
    .maybeSingle();
  if (error) return { ok: false as const, error: error.message };
  if (!data) return { ok: false as const, error: "not_found" };
  return { ok: true as const, data: data as RouteStatsRow };
}

async function loadDetail(row: RouteStatsRow, citySlug: string) {
  const supabase = createPublicSupabaseClient();
  const stops = await listStops(supabase, row.route_id);
  if (!stops.ok) return { ok: false as const, error: stops.error };
  const details = stops.rows.map(toStopDetail);
  const card = toCard(row, citySlug, detailToTrace(details));
  const detail: RouteDetail = {
    ...card,
    status: row.status as RouteStatus,
    description: row.description,
    publishedAt: row.published_at,
    stops: details,
  };
  return { ok: true as const, route: detail };
}

function toCard(row: RouteStatsRow, citySlug: string, stops: TraceStop[]): RouteCardData {
  return {
    routeId: row.route_id,
    citySlug,
    slug: row.slug,
    title: row.title,
    stopsCount: row.stops_count ?? 0,
    totalMinutes: routeTotalMinutes(stops, { stay: row.stay_minutes_total, travel: row.walk_minutes_total }),
    ratingAvg: row.rating_avg === null ? null : Number(row.rating_avg),
    ratingCount: Number(row.rating_count ?? 0),
    primaryType: row.primary_type,
    mode: row.mode ?? "walk",
    version: row.version ?? 1,
    stops,
  };
}
