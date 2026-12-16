export type { Database } from "./database";

export type RouteStatus = "draft" | "published" | "hidden";

export type RouteMode = "walk" | "drive" | "mixed";

export type LegMode = "walk" | "drive";

export type UserRole = "user" | "creator" | "admin";

export type RouteEventKind = "started" | "completed" | "shared";

export type CategoryGroup =
  | "green"
  | "food"
  | "culture"
  | "sport"
  | "viewpoint"
  | "heritage"
  | "other";

export type ReportReason = "closed" | "moved" | "wrong_info" | "other";

/** Suggested route type, one of the groups or "mixed" (SPEC v2 section 2.4). */
export type RouteType = CategoryGroup | "mixed";

export interface LatLng {
  lat: number;
  lng: number;
}
