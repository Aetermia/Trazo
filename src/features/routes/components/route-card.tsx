import { Tag } from "@/shared/ui";
import { typeLabel, formatDuration, formatRating, isBelowRankingMin, modeLabel } from "./format";
import { RouteTrace } from "./route-trace";
import type { RouteCardData } from "../types";

/**
 * List card: the RouteTrace is the visual identity, no photos (SPEC section 7).
 */
export function RouteCard({ route }: { route: RouteCardData }) {
  return (
    <a
      href={`/${route.citySlug}/${route.slug}`}
      className="group block overflow-hidden rounded-sm border border-line bg-paper-raised shadow-soft transition hover:-translate-y-0.5 hover:shadow-lift"
    >
      <div className="bg-accent-soft/40 px-3 pt-2">
        <RouteTrace stops={route.stops} className="h-28 w-full" />
      </div>
      <div className="p-4">
        <div className="flex items-start justify-between gap-3">
          <h3 className="font-display text-xl leading-snug font-semibold group-hover:text-accent">{route.title}</h3>
          <Tag tone={isBelowRankingMin(route.ratingCount) ? "neutral" : "accent"}>
            {formatRating(route.ratingAvg, route.ratingCount)}
          </Tag>
        </div>
        <p className="tnum mt-1.5 text-sm text-ink-soft">
          {route.stopsCount} paradas · ≈ {formatDuration(route.totalMinutes)} {modeLabel(route.mode)}
        </p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          <Tag>{typeLabel(route.primaryType)}</Tag>
        </div>
      </div>
    </a>
  );
}
