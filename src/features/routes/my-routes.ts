import { createSsrClient } from "@/shared/lib/supabase-server";

export interface MyRoute {
  slug: string;
  title: string;
  status: "draft" | "published" | "hidden";
  citySlug: string;
  stopsCount: number;
  ratingCount: number;
  ratingAvg: number | null;
  completionsCount: number;
}

/** Reads the signed-in user's own routes (RLS: author only for drafts). */
export async function listMyRoutes(userId: string): Promise<MyRoute[]> {
  const supabase = await createSsrClient();
  const { data: own } = await supabase
    .from("routes")
    .select("id, title, status, slug, cities(slug)")
    .eq("author_id", userId)
    .order("created_at", { ascending: false });

  const rows = own ?? [];
  if (rows.length === 0) return [];
  return aggregateStats(supabase, rows as unknown as OwnRouteRow[]);
}

type OwnRouteRow = { id: string; title: string; status: string; slug: string; cities: { slug: string } | null };

type StatRow = {
  stops_count: number | null;
  rating_count: number | null;
  rating_avg: number | null;
  completions_count: number | null;
};

async function aggregateStats(
  supabase: Awaited<ReturnType<typeof createSsrClient>>,
  routes: OwnRouteRow[],
): Promise<MyRoute[]> {
  const { data: stats } = await supabase
    .from("route_stats")
    .select("route_id, stops_count, rating_count, rating_avg, completions_count")
    .in("route_id", routes.map((route) => route.id));

  const byRoute = new Map((stats ?? []).map((row) => [row.route_id, row]));
  return routes.map((route) => toMyRoute(route, byRoute.get(route.id) as StatRow | undefined));
}

const DEFAULT_STAT: StatRow = { stops_count: 0, rating_count: 0, rating_avg: null, completions_count: 0 };

function toMyRoute(route: OwnRouteRow, stat: StatRow = DEFAULT_STAT): MyRoute {
  const { stops_count, rating_count, rating_avg, completions_count } = stat;
  return {
    slug: route.slug,
    title: route.title,
    status: route.status as MyRoute["status"],
    citySlug: route.cities?.slug ?? "",
    stopsCount: stops_count ?? 0,
    ratingCount: Number(rating_count ?? 0),
    ratingAvg: rating_avg === null ? null : Number(rating_avg),
    completionsCount: Number(completions_count ?? 0),
  };
}
