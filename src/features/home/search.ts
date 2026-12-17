"use client";

import { useEffect, useRef } from "react";
import { createPublicSupabaseClient } from "@/shared/lib/supabase-public";

export interface CityHit {
  slug: string;
  name: string;
}

export interface RouteHit {
  slug: string;
  title: string;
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

async function runSearch(term: string, attempt: SearchAttempt): Promise<void> {
  const query = term.trim();
  if (query.length < 2) return attempt.onResults(EMPTY_RESULTS);

  const supabase = createPublicSupabaseClient();
  const [cityResult, routeResult, placeResult] = await Promise.all([
    supabase.from("cities").select("slug, name").ilike("name", `%${query}%`).limit(3),
    supabase
      .from("route_stats")
      .select("slug, title")
      .eq("status", "published")
      .ilike("title", `%${query}%`)
      .limit(5),
    searchPlaces(query),
  ]);
  // A newer keystroke started a newer search: this stale response is dropped.
  if (attempt.generationRef.current !== attempt.generation) return;
  attempt.onResults({
    cities: cityResult.data ?? [],
    routes: routeResult.data ?? [],
    places: placeResult,
  });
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
  return cities.find((city) =>
    places.some((place) => normalize(place.name) === normalize(city.name)),
  );
}

export function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

export function currentPosition(): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, (error) => {
      reject(new Error(error.code === error.PERMISSION_DENIED ? "denied" : "unavailable"));
    }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 });
  });
}

/**
 * Published routes ordered by how close they are to the user (the distance
 * to their closest stop). The app shows walks, not businesses: a route is
 * "near" when one of its stops is.
 */
export async function nearbyRoutes(lat: number, lng: number): Promise<NearRoute[]> {
  const supabase = createPublicSupabaseClient();
  const { data: routes, error: routesError } = await supabase
    .from("route_stats")
    .select("route_id, slug, title, stops_count, walk_minutes_total")
    .eq("status", "published")
    .order("is_featured", { ascending: false })
    .limit(20);
  if (routesError) throw new Error("query");

  const ids = (routes ?? []).map((route) => route.route_id);
  const { data: stops } = await supabase
    .from("route_stops")
    .select("route_id, places(lat, lng)")
    .in("route_id", ids)
    .limit(500);

  const byRoute = closestStopDistances(stops ?? [], { lat, lng });

  return (routes ?? [])
    .filter((route) => byRoute.has(route.route_id))
    .map((route) => ({
      slug: route.slug,
      title: route.title,
      stopsCount: route.stops_count ?? 0,
      totalMinutes: route.walk_minutes_total ?? 0,
      distanceMeters: byRoute.get(route.route_id) ?? 0,
    }))
    .sort((a, b) => a.distanceMeters - b.distanceMeters);
}

export interface NearRoute {
  slug: string;
  title: string;
  stopsCount: number;
  totalMinutes: number;
  /** Distance from the user to the route's closest stop, in meters. */
  distanceMeters: number;
}

type StopRow = { route_id: string; places: { lat: number; lng: number } | null };

/** Distance (meters) from the user to the closest stop of each route. */
function closestStopDistances(stops: StopRow[], origin: { lat: number; lng: number }): Map<string, number> {
  const byRoute = new Map<string, number>();
  for (const stop of stops) {
    if (!stop.places) continue;
    const distance = haversine(origin, stop.places);
    const current = byRoute.get(stop.route_id);
    if (current === undefined || distance < current) byRoute.set(stop.route_id, distance);
  }
  return byRoute;
}

export function haversine(from: { lat: number; lng: number }, to: { lat: number; lng: number }): number {
  const toRad = Math.PI / 180;
  const dLat = (to.lat - from.lat) * toRad;
  const dLng = (to.lng - from.lng) * toRad;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(from.lat * toRad) * Math.cos(to.lat * toRad) * Math.sin(dLng / 2) ** 2;
  return Math.round(6371000 * 2 * Math.asin(Math.sqrt(a)));
}

