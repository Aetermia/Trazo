import { createSsrClient } from "@/shared/lib/supabase-server";

export interface DraftStop {
  stopId: string;
  placeId: string;
  position: number;
  stayMinutes: number;
  note: string | null;
  placeName: string;
}

export interface DraftRoute {
  slug: string;
  title: string;
  description: string | null;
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
    .select("id, slug, title, description")
    .eq("slug", slug)
    .maybeSingle();

  if (!route) return null;

  const { data: stops } = await supabase
    .from("route_stops")
    .select("id, place_id, position, stay_minutes, note, places!inner(name)")
    .eq("route_id", route.id)
    .order("position", { ascending: true });

  return {
    slug: route.slug,
    title: route.title,
    description: route.description,
    stops: (stops ?? []).map((stop) => ({
      stopId: stop.id,
      placeId: stop.place_id,
      position: stop.position,
      stayMinutes: stop.stay_minutes,
      note: stop.note,
      placeName: (stop.places as { name: string }).name,
    })),
  };
}
