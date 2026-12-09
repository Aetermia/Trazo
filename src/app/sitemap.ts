import type { MetadataRoute } from "next";

/** Dynamic sitemap: cities + published routes (SPEC section 9). */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const supabase = (
    await import("@/shared/lib/supabase-public")
  ).createPublicSupabaseClient();

  const { data: cities } = await supabase.from("cities").select("slug");
  const { data: routes } = await supabase
    .from("route_stats")
    .select("slug, cities!inner(slug), published_at")
    .eq("status", "published")
    .order("published_at", { ascending: false });

  const cityEntries = citySitemap(base, cities ?? []);
  const routeEntries = routeSitemap(base, routes ?? []);
  return [{ url: base, changeFrequency: "daily", priority: 1 }, ...cityEntries, ...routeEntries];
}

function citySitemap(base: string, cities: { slug: string }[]): MetadataRoute.Sitemap {
  return cities.map((city) => ({
    url: `${base}/${city.slug}`,
    changeFrequency: "daily" as const,
    priority: 0.8,
  }));
}

function routeSitemap(base: string, routes: RouteSitemapRow[]): MetadataRoute.Sitemap {
  return routes.map((route) => ({
    url: `${base}/${route.cities.slug}/${route.slug}`,
    lastModified: route.published_at ?? undefined,
    changeFrequency: "weekly" as const,
    priority: 0.9,
  }));
}

interface RouteSitemapRow {
  slug: string;
  published_at: string | null;
  cities: { slug: string };
}
