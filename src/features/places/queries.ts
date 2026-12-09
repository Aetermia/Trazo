import { createPublicSupabaseClient } from "@/shared/lib/supabase-public";

export interface PlaceOption {
  id: string;
  name: string;
  lat: number;
  lng: number;
  categoryGroup: string;
  osmCategory: string;
  address: string | null;
}

/** Place search by name for the route editor (SPEC phase 6). */
export async function searchPlaces(query: string): Promise<PlaceOption[]> {
  const supabase = createPublicSupabaseClient();
  const term = query.trim();
  let request = supabase
    .from("places")
    .select("id, name, lat, lng, category_group, osm_category, address")
    .eq("is_active", true)
    .order("name")
    .limit(10);

  if (term.length > 0) {
    request = request.ilike("name", `%${term}%`);
  }

  const { data } = await request;
  return (data ?? []).map((row) => ({
    id: row.id,
    name: row.name,
    lat: row.lat,
    lng: row.lng,
    categoryGroup: row.category_group,
    osmCategory: row.osm_category,
    address: row.address,
  }));
}
