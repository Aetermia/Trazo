import { Tag } from "@/shared/ui";
import { typeLabel, formatDuration, formatRating } from "./format";
import { RouteTrace } from "./route-trace";
import type { RouteCardData, RouteStopDetail } from "../types";

const MIN_RATINGS_FOR_RANKING = 5;

interface RouteCardProps {
  route: RouteCardData;
  stops?: Pick<RouteStopDetail, "placeLat" | "placeLng" | "position">[];
}

/**
 * List card: the RouteTrace is the visual identity, no photos (SPEC section 7).
 */
export function RouteCard({ route, stops }: RouteCardProps) {
  const belowMin = route.ratingCount < MIN_RATINGS_FOR_RANKING;

  return (
    <a
      href={`/${route.citySlug}/${route.slug}`}
      className="block rounded-sm border border-line bg-paper-raised p-4 transition-colors hover:border-line-strong"
    >
      <CardHead route={route} belowMin={belowMin} />
      <RouteTrace stops={stops ?? []} className="mt-2 h-32 w-full" />
      <p className="tnum mt-2 text-sm text-ink-soft">
        {route.stopsCount} paradas · ≈ {formatDuration(route.totalMinutes)} ·{" "}
        {formatRating(route.ratingAvg, route.ratingCount)}
      </p>
    </a>
  );
}

function CardHead({ route, belowMin }: { route: RouteCardData; belowMin: boolean }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <h3 className="font-display text-lg leading-snug font-semibold">{route.title}</h3>
      <Tag tone={belowMin ? "neutral" : "accent"}>
        {belowMin ? "Nuevo" : typeLabel(route.primaryType)}
      </Tag>
    </div>
  );
}
