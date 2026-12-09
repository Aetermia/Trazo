import { formatDuration, formatRating } from "./format";
import { RouteTrace } from "./route-trace";
import type { RouteCardData, RouteDetail } from "../types";

type HeaderRoute = Pick<
  RouteCardData,
  "title" | "stopsCount" | "totalMinutes" | "ratingAvg" | "ratingCount"
> &
  Pick<RouteDetail, "description" | "stops">;

interface RouteHeaderProps {
  route: HeaderRoute;
}

/** Detail page header: title, metrics, trace and description (SPEC section 7). */
export function RouteHeader({ route }: RouteHeaderProps) {
  return (
    <>
      <h1 className="font-display text-2xl leading-tight font-semibold">{route.title}</h1>
      <p className="tnum mt-1 text-sm text-ink-soft">
        {route.stopsCount} paradas · ≈ {formatDuration(route.totalMinutes)} ·{" "}
        {formatRating(route.ratingAvg, route.ratingCount)}
      </p>
      <RouteTrace stops={route.stops} className="mt-3 h-40 w-full" />
      {route.description ? (
        <p className="mt-3 text-[15px] leading-relaxed text-ink">{route.description}</p>
      ) : null}
    </>
  );
}
