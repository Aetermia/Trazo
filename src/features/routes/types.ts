import type { LegMode, RouteMode, RouteStatus } from "@/shared/types";

export interface TraceStop {
  position: number;
  lat: number;
  lng: number;
  stayMinutes: number;
  /** How the leg INTO this stop is done; ignored for the first stop. */
  legMode: LegMode;
}

export interface RouteCardData {
  routeId: string;
  citySlug: string;
  slug: string;
  title: string;
  stopsCount: number;
  totalMinutes: number;
  ratingAvg: number | null;
  ratingCount: number;
  primaryType: string | null;
  mode: RouteMode;
  version: number;
  stops: TraceStop[];
}

export type RouteDetail = Omit<RouteCardData, "stops"> & {
  status: RouteStatus;
  description: string | null;
  publishedAt: string | null;
  stops: RouteStopDetail[];
};

export interface RouteStopDetail {
  stopId: string;
  placeId: string;
  position: number;
  stayMinutes: number;
  legMode: LegMode;
  note: string | null;
  placeName: string;
  placeLat: number;
  placeLng: number;
  placeCategory: string;
  categoryGroup: string;
  address: string | null;
  openingHours: string | null;
}

export interface RouteStatsRow {
  route_id: string;
  city_id: string;
  slug: string;
  title: string;
  description: string | null;
  status: string;
  mode: RouteMode;
  version: number;
  is_featured: boolean;
  stops_count: number | null;
  stay_minutes_total: number | null;
  walk_minutes_total: number | null;
  rating_avg: number | null;
  rating_count: number | null;
  completions_count: number | null;
  started_count: number | null;
  primary_type: string | null;
  published_at: string | null;
}

export interface StopRow {
  id: string;
  place_id: string;
  position: number;
  stay_minutes: number;
  leg_mode: LegMode;
  note: string | null;
  places: {
    name: string;
    lat: number;
    lng: number;
    osm_category: string;
    category_group: string;
    address: string | null;
    opening_hours: string | null;
  };
}
