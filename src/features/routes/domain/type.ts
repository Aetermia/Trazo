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
 * Suggests the route type from its stops (SPEC v2 section 2.4): the group
 * most stops belong to; a tie or an empty route suggests "mixed". The author
 * confirms or changes it before publishing.
 */
export function suggestedRouteType(stops: RouteStopGroup[]): RouteTypeResult {
  const composition = countShares(stops);
  const shares = Object.values(composition).sort((a, b) => b - a);
  const isTie = shares.length > 1 && shares[0] === shares[1];

  if (shares.length === 0) {
    return { type: "mixed", composition: {} };
  }

  const [top] = Object.entries(composition)
    .sort((a, b) => (b[1] as number) - (a[1] as number))
    .map(([group]) => group) as [CategoryGroup];

  return { type: isTie ? "mixed" : top, composition };
}

function countShares(
  stops: RouteStopGroup[],
): Partial<Record<CategoryGroup, number>> {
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
