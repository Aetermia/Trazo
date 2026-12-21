"use client";

import { useEffect, useRef } from "react";
import { createPublicSupabaseClient } from "@/shared/lib/supabase-public";
import { calculateTotalMinutes, distanceMeters } from "@/shared/lib/geo";

export interface CityHit {
  slug: string;
  name: string;
}

export interface RouteHit {
  slug: string;
  title: string;
  citySlug: string;
}

/** A city suggested by the geocoder that our app may not cover yet. */
export interface PlaceHit {
  id: number;
  name: string;
  label: string;
}

/** Everything the search box shows at once. */
export interface SearchResults {
  cities: CityHit[];
  routes: RouteHit[];
  places: PlaceHit[];
}

const EMPTY_RESULTS: SearchResults = { cities: [], routes: [], places: [] };

/** "Near me" means a stop within this distance; farther routes are not near. */
export const NEAR_RADIUS_M = 50_000;

/** Debounced search: our cities + published routes, and geocoder city suggestions. */
export function useRouteSearch(term: string, onResults: (results: SearchResults) => void): void {
  const generationRef = useRef(0);
  useEffect(() => {
    const state = { onResults, generation: ++generationRef.current, generationRef };
    const timer = setTimeout(() => void runSearch(term, state), 250);
    return () => clearTimeout(timer);
  }, [term, onResults]);
}

interface SearchAttempt {
  onResults: (results: SearchResults) => void;
  generation: number;
  generationRef: React.RefObject<number>;
}

/** ilike wildcards typed by the visitor are literal text, not patterns. */
function likeTerm(query: string): string {
  return `%${query.replace(/[\\%_]/g, (char) => `\\${char}`)}%`;
}

async function runSearch(term: string, attempt: SearchAttempt): Promise<void> {
  const query = term.trim();
  if (query.length < 2) return attempt.onResults(EMPTY_RESULTS);

  const supabase = createPublicSupabaseClient();
  const [cityResult, routeResult, placeResult, slugs] = await Promise.all([
    supabase.from("cities").select("slug, name").ilike("name", likeTerm(query)).limit(3),
    supabase.from("route_stats").select("slug, title, city_id").eq("status", "published").ilike("title", likeTerm(query)).limit(5),
    searchPlaces(query),
    citySlugs(),
  ]);
  // A newer keystroke started a newer search: this stale response is dropped.
  if (attempt.generationRef.current !== attempt.generation) return;
  attempt.onResults({
    cities: cityResult.data ?? [],
    routes: (routeResult.data ?? []).map((route) => ({ slug: route.slug, title: route.title, citySlug: slugs.get(route.city_id) ?? "" })),
    places: placeResult,
  });
}

async function citySlugs(): Promise<Map<string, string>> {
  const { data } = await createPublicSupabaseClient().from("cities").select("id, slug");
  return new Map((data ?? []).map((city) => [city.id, city.slug]));
}

/** City suggestions from our /api/geocode proxy (Nominatim). */
async function searchPlaces(query: string): Promise<PlaceHit[]> {
  try {
    const response = await fetch(`/api/geocode?q=${encodeURIComponent(query)}`);
    if (!response.ok) return [];
    const body = (await response.json()) as { results: PlaceHit[] };
    return body.results ?? [];
  } catch {
    return [];
  }
}

/** Cities we already cover, matched without accents or case. */
export function coveredCity(places: PlaceHit[], cities: CityHit[]): CityHit | undefined {
  return cities.find((city) => places.some((place) => normalize(place.name) === normalize(city.name)));
}

export function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

export function currentPosition(): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    if (!("geolocation" in navigator)) return reject(new Error("unavailable"));
    navigator.geolocation.getCurrentPosition(resolve, (error) => {
      reject(new Error(error.code === error.PERMISSION_DENIED ? "denied" : "unavailable"));
    }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 });
  });
}

export interface NearRoute {
  slug: string;
  title: string;
  citySlug: string;
  stopsCount: number;
  totalMinutes: number;
  /** Distance from the user to the route's closest stop, in meters. */
  distanceMeters: number;
}

type StopRow = {
  route_id: string;
  stay_minutes: number;
  leg_mode: "walk" | "drive";
  places: { lat: number; lng: number } | null;
};

/**
 * Published routes with a stop within NEAR_RADIUS_M of the user, closest
 * first. The app shows walks, not businesses: a route is near when one of
 * its stops is.
 */
export async function nearbyRoutes(lat: number, lng: number): Promise<NearRoute[]> {
  const supabase = createPublicSupabaseClient();
  const [{ data: routes, error }, slugs] = await Promise.all([
    supabase.from("route_stats").select("route_id, slug, title, city_id, stops_count").eq("status", "published").order("is_featured", { ascending: false }).limit(50),
    citySlugs(),
  ]);
  if (error) throw new Error("query");

  const { data: stops } = await supabase
    .from("route_stops")
    .select("route_id, stay_minutes, leg_mode, places(lat, lng)")
    .in("route_id", (routes ?? []).map((route) => route.route_id))
    .order("position", { ascending: true })
    .limit(1000);
  const byRoute = groupStops((stops ?? []) as unknown as StopRow[]);

  return (routes ?? [])
    .map((route) => toNearRoute(route, byRoute.get(route.route_id) ?? [], { lat, lng, citySlug: slugs.get(route.city_id) ?? "" }))
    .filter((route) => route.distanceMeters <= NEAR_RADIUS_M)
    .sort((a, b) => a.distanceMeters - b.distanceMeters);
}

function groupStops(stops: StopRow[]): Map<string, StopRow[]> {
  const byRoute = new Map<string, StopRow[]>();
  for (const stop of stops) {
    if (!stop.places) continue;
    byRoute.set(stop.route_id, [...(byRoute.get(stop.route_id) ?? []), stop]);
  }
  return byRoute;
}

function toNearRoute(
  route: { slug: string; title: string; stops_count: number | null },
  stops: StopRow[],
  origin: { lat: number; lng: number; citySlug: string },
): NearRoute {
  const located = stops.map((stop) => ({ ...stop.places!, stayMinutes: stop.stay_minutes, legMode: stop.leg_mode }));
  const closest = Math.min(Infinity, ...located.map((stop) => distanceMeters(origin, stop)));
  return {
    slug: route.slug,
    title: route.title,
    citySlug: origin.citySlug,
    stopsCount: Number(route.stops_count ?? 0),
    totalMinutes: calculateTotalMinutes(located),
    distanceMeters: Math.round(closest),
  };
}
