import { Tag } from "@/shared/ui";
import { formatDuration, formatRating, isBelowRankingMin, modeLabel, typeLabel } from "./format";
import { RouteTrace } from "./route-trace";
import type { RouteDetail } from "../types";

/** Detail page header: title, metrics, trace and description (SPEC section 7). */
export function RouteHeader({ route }: { route: RouteDetail }) {
  return (
    <>
      <div className="flex flex-wrap gap-1.5">
        <Tag tone="accent">{typeLabel(route.primaryType)}</Tag>
        <Tag>{modeLabel(route.mode)}</Tag>
        <Tag tone={isBelowRankingMin(route.ratingCount) ? "neutral" : "accent"}>
          {formatRating(route.ratingAvg, route.ratingCount)}
        </Tag>
      </div>
      <h1 className="font-display mt-3 text-[2rem] leading-tight font-semibold">{route.title}</h1>
      <p className="tnum mt-1 text-[15px] text-ink-soft">
        {route.stopsCount} paradas · ≈ {formatDuration(route.totalMinutes)} {modeLabel(route.mode)}
      </p>
      <div className="mt-4 rounded-sm bg-paper-raised p-3 shadow-soft">
        <RouteTrace stops={route.stops.map((stop) => ({ lat: stop.placeLat, lng: stop.placeLng }))} className="h-40 w-full" />
      </div>
      {route.description ? (
        <p className="mt-4 text-[15px] leading-relaxed text-ink">{route.description}</p>
      ) : null}
    </>
  );
}
