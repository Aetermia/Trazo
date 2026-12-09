import type { Metadata } from "next";
import type { RouteDetail } from "./types";

const SITE_NAME = "Trazo";

export function routeMetadata(route: RouteDetail, citySlug: string): Metadata {
  const path = `/${citySlug}/${route.slug}`;
  return {
    title: route.title,
    alternates: { canonical: path },
    description: route.description ?? `${route.stopsCount} paradas para recorrer a pie.`,
    openGraph: {
      title: route.title,
      description: route.description ?? `${route.stopsCount} paradas para recorrer a pie.`,
      url: path,
      siteName: SITE_NAME,
      type: "article",
    },
  };
}

/** JSON-LD TouristTrip with the itinerary item list (SPEC section 9). */
export function routeJsonLd(route: RouteDetail, citySlug: string): string {
  return JSON.stringify({
    "@context": "https://schema.org",
    "@type": "TouristTrip",
    name: route.title,
    description: route.description ?? undefined,
    url: `/${citySlug}/${route.slug}`,
    touristType: "Caminata urbana",
    itinerary: {
      "@type": "ItemList",
      numberOfItems: route.stops.length,
      itemListElement: route.stops.map((stop) => ({
        "@type": "ListItem",
        position: stop.position,
        item: {
          "@type": "Place",
          name: stop.placeName,
          geo: {
            "@type": "GeoCoordinates",
            latitude: stop.placeLat,
            longitude: stop.placeLng,
          },
        },
      })),
    },
  })
    .replace(/</g, "\\u003c");
}
