import { createPublicSupabaseClient } from "@/shared/lib/supabase-public";

export interface City {
  id: string;
  slug: string;
  name: string;
}

/** A covered city by URL slug; null when we don't cover it (404). */
export async function getCityBySlug(slug: string): Promise<City | null> {
  const supabase = createPublicSupabaseClient();
  const { data } = await supabase.from("cities").select("id, slug, name").eq("slug", slug).maybeSingle();
  return data ?? null;
}

export async function listCities(): Promise<City[]> {
  const supabase = createPublicSupabaseClient();
  const { data } = await supabase.from("cities").select("id, slug, name").order("name");
  return data ?? [];
}

export async function citySlugById(id: string): Promise<string> {
  const supabase = createPublicSupabaseClient();
  const { data } = await supabase.from("cities").select("slug").eq("id", id).maybeSingle();
  return data?.slug ?? "";
}
