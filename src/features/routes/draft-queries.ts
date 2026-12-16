import { createSsrClient } from "@/shared/lib/supabase-server";

export interface DraftStop {
  stopId: string;
  placeId: string;
  position: number;
  stayMinutes: number;
  note: string | null;
  placeName: string;
  legMode: "walk" | "drive";
  reportsCount: number;
}

export interface DraftRoute {
  slug: string;
  title: string;
  description: string | null;
  mode: "walk" | "drive" | "mixed";
  stops: DraftStop[];
}

/**
 * Loads the user's own route for editing. Uses the SSR client so RLS sees
 * the session; drafts of other users are invisible.
 */
export async function loadOwnDraft(slug: string): Promise<DraftRoute | null> {
  const supabase = await createSsrClient();
  const { data: route } = await supabase
    .from("routes")
    .select("id, slug, title, description, mode")
    .eq("slug", slug)
    .maybeSingle();

  if (!route) return null;

  const { data: stops } = await supabase
    .from("route_stops")
    .select("id, place_id, position, stay_minutes, note, leg_mode, places!inner(name)")
    .eq("route_id", route.id)
    .order("position", { ascending: true });

  const prepared = toDraftStops(stops ?? []);
  await attachReportCounts(supabase, prepared);

  return {
    slug: route.slug,
    title: route.title,
    description: route.description,
    mode: route.mode,
    stops: prepared,
  };
}

function toDraftStops(stops: DraftStopRow[]): DraftStop[] {
  return stops.map((stop) => ({
    stopId: stop.id,
    placeId: stop.place_id,
    position: stop.position,
    stayMinutes: stop.stay_minutes,
    note: stop.note,
    placeName: (stop.places as { name: string }).name,
    legMode: stop.leg_mode,
    reportsCount: 0,
  }));
}

interface DraftStopRow {
  id: string;
  place_id: string;
  position: number;
  stay_minutes: number;
  note: string | null;
  leg_mode: "walk" | "drive";
  places: { name: string };
}

/** Author-visible report counter per stop place (SPEC phase 8). */
async function attachReportCounts(
  supabase: Awaited<ReturnType<typeof createSsrClient>>,
  stops: DraftStop[],
): Promise<void> {
  if (stops.length === 0) return;
  const { data } = await supabase
    .from("place_report_counts")
    .select("place_id, reports_count")
    .in(
      "place_id",
      stops.map((stop) => stop.placeId),
    );
  const counts = new Map((data ?? []).map((row) => [row.place_id, row.reports_count]));
  for (const stop of stops) {
    stop.reportsCount = counts.get(stop.placeId) ?? 0;
  }
}
