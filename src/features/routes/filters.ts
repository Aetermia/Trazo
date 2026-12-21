import type { ExploreFilters } from "./queries";

type Op = "eq" | "gte" | "lte" | "is";
type FilterCondition = [column: string, op: Op, value: number | string | null];

/** URL filters → PostgREST conditions. "mixed" is a real mode and a real type. */
export function conditionsOf(filters: ExploreFilters): FilterCondition[] {
  return [
    ...condition("mode", filters.mode, "eq"),
    ...typeCondition(filters.type),
    ...condition("stay_minutes_total", filters.minMinutes, "gte"),
    ...condition("stay_minutes_total", filters.maxMinutes, "lte"),
    ...condition("stops_count", filters.minStops, "gte"),
    ...condition("stops_count", filters.maxStops, "lte"),
    ...condition("rating_avg", filters.minRating, "gte"),
  ];
}

function condition(column: string, value: string | number | undefined, op: Op): FilterCondition[] {
  return value === undefined ? [] : [[column, op, value]];
}

/** A tie between groups is stored as primary_type null: that is "mixto". */
function typeCondition(type: ExploreFilters["type"]): FilterCondition[] {
  if (type === undefined) return [];
  return type === "mixed" ? [["primary_type", "is", null]] : [["primary_type", "eq", type]];
}

interface QueryLike {
  eq(column: string, value: unknown): unknown;
  gte(column: string, value: unknown): unknown;
  lte(column: string, value: unknown): unknown;
  is(column: string, value: null): unknown;
}

export function applyConditions<Q>(query: Q, conditions: FilterCondition[]): Q {
  let result = query as unknown as QueryLike;
  for (const [column, op, value] of conditions) {
    result = (op === "is" ? result.is(column, null) : result[op](column, value)) as QueryLike;
  }
  return result as unknown as Q;
}
