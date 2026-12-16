import type { MetadataRoute } from "next";

/** Dynamic sitemap: cities + published routes (SPEC section 9). */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const supabase = (
    await import("@/shared/lib/supabase-public")
  ).createPublicSupabaseClient();

  const { data: cities } = await supabase.from("cities").select("id, slug");
  const { data: routes } = await supabase
    .from("route_stats")
    .select("slug, city_id, published_at")
    .eq("status", "published")
    .order("published_at", { ascending: false });

  const citySlugById = new Map((cities ?? []).map((city) => [city.id, city.slug]));
  const cityEntries = citySitemap(base, cities ?? []);
  const routeEntries = routeSitemap(base, routes ?? [], citySlugById);
  return [{ url: base, changeFrequency: "daily", priority: 1 }, ...cityEntries, ...routeEntries];
}

function citySitemap(base: string, cities: { slug: string }[]): MetadataRoute.Sitemap {
  return cities.map((city) => ({
    url: `${base}/${city.slug}`,
    changeFrequency: "daily" as const,
    priority: 0.8,
  }));
}

function routeSitemap(
  base: string,
  routes: { slug: string; city_id: string; published_at: string | null }[],
  citySlugById: Map<string, string>,
): MetadataRoute.Sitemap {
  return routes
    .filter((route) => citySlugById.has(route.city_id))
    .map((route) => ({
      url: `${base}/${citySlugById.get(route.city_id)}/${route.slug}`,
      lastModified: route.published_at ?? undefined,
      changeFrequency: "weekly" as const,
      priority: 0.9,
    }));
}
