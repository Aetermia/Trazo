import { MIN_RATINGS_FOR_RANKING } from "@/shared/config";

export interface RouteRatingStats {
  ratingAvg: number | null;
  ratingCount: number;
}

/** Whether the route may appear in rankings and rating-based ordering. */
export function canRank(stats: RouteRatingStats): boolean {
  return (
    stats.ratingCount >= MIN_RATINGS_FOR_RANKING && stats.ratingAvg !== null
  );
}
