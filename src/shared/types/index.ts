export type { Database } from "./database";

export type RouteStatus = "draft" | "published";

export type CategoryGroup =
  | "green"
  | "food"
  | "culture"
  | "sport"
  | "viewpoint"
  | "heritage"
  | "other";

export type ReportReason = "closed" | "moved" | "wrong_info" | "other";

/** Derived route type, one of the groups or "mixed" (SPEC section 2.4). */
export type RouteType = CategoryGroup | "mixed";

export interface LatLng {
  lat: number;
  lng: number;
}
