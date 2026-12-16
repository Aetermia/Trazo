"use client";

import { useEffect } from "react";
import { createPublicSupabaseClient } from "@/shared/lib/supabase-public";

export interface CityHit {
  slug: string;
  name: string;
}

export interface RouteHit {
  slug: string;
  title: string;
}

type Setter<T> = (value: T) => void;

/** Debounced search: cities + published routes, from 2 characters on. */
export function useRouteSearch(term: string, setCities: Setter<CityHit[]>, setRoutes: Setter<RouteHit[]>): void {
  useEffect(() => {
    const timer = setTimeout(async () => {
      const query = term.trim();
      if (query.length < 2) {
        setCities([]);
        setRoutes([]);
        return;
      }
      const supabase = createPublicSupabaseClient();
      const [cityResult, routeResult] = await Promise.all([
        supabase.from("cities").select("slug, name").ilike("name", `%${query}%`).limit(3),
        supabase
          .from("route_stats")
          .select("slug, title")
          .eq("status", "published")
          .ilike("title", `%${query}%`)
          .limit(5),
      ]);
      setCities(cityResult.data ?? []);
      setRoutes(routeResult.data ?? []);
    }, 250);
    return () => clearTimeout(timer);
  }, [term, setCities, setRoutes]);
}

export interface NearPlace {
  id: string;
  name: string;
  lat: number;
  lng: number;
  categoryGroup: string;
  distanceMeters: number;
}

export function currentPosition(): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, (error) => {
      reject(new Error(error.code === error.PERMISSION_DENIED ? "denied" : "unavailable"));
    }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 });
  });
}

/** Places within ~3 km of the point, nearest first. */
export async function nearbyPlaces(lat: number, lng: number): Promise<NearPlace[]> {
  const supabase = createPublicSupabaseClient();
  const pad = 0.03;
  const { data, error } = await supabase
    .from("places")
    .select("id, name, lat, lng, category_group")
    .gt("lat", lat - pad)
    .lt("lat", lat + pad)
    .gt("lng", lng - pad)
    .lt("lng", lng + pad)
    .limit(100);
  if (error) throw new Error("query");

  const origin = { lat, lng };
  return (data ?? [])
    .map((place) => ({
      id: place.id,
      name: place.name,
      lat: place.lat,
      lng: place.lng,
      categoryGroup: place.category_group,
      distanceMeters: haversine(origin, { lat: place.lat, lng: place.lng }),
    }))
    .sort((a, b) => a.distanceMeters - b.distanceMeters)
    .slice(0, 8);
}

export function formatDistance(meters: number): string {
  return meters < 1000 ? `${meters} m` : `${(meters / 1000).toFixed(1)} km`;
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
