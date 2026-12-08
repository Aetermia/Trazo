import { PRIMARY_TYPE_THRESHOLD } from "@/shared/config";
import type { CategoryGroup, RouteType } from "@/shared/types";

export interface RouteStopGroup {
  categoryGroup: CategoryGroup;
}

export interface RouteTypeResult {
  type: RouteType;
  /** Share (0..1) of stops per group; only groups present in the route. */
  composition: Partial<Record<CategoryGroup, number>>;
}

/**
 * Derives the route type from its stops (SPEC section 2.4): type X when at
 * least 70% of stops belong to group X, otherwise "mixed".
 */
export function deriveRouteType(stops: RouteStopGroup[]): RouteTypeResult {
  const composition = countShares(stops);
  const top = Object.entries(composition).at(0);

  if (!top) {
    return { type: "mixed", composition: {} };
  }

  const [group, share] = top as [CategoryGroup, number];
  const type: RouteType =
    share >= PRIMARY_TYPE_THRESHOLD ? group : "mixed";
  return { type, composition };
}

function countShares(
  stops: RouteStopGroup[],
): Partial<Record<CategoryGroup, number>> {
  if (stops.length === 0) {
    return {};
  }

  const counts = new Map<CategoryGroup, number>();
  for (const stop of stops) {
    counts.set(stop.categoryGroup, (counts.get(stop.categoryGroup) ?? 0) + 1);
  }

  const composition: Partial<Record<CategoryGroup, number>> = {};
  for (const [group, count] of counts) {
    composition[group] = count / stops.length;
  }
  return composition;
}
