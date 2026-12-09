import { typeLabel } from "./format";
import type { RouteStopDetail } from "../types";

interface RouteCompositionProps {
  stops: Pick<RouteStopDetail, "categoryGroup">[];
}

/** Group composition as percentage tags, shown on the detail page (SPEC 2.4). */
export function RouteComposition({ stops }: RouteCompositionProps) {
  const entries = compositionOf(stops);
  return (
    <ul className="flex flex-wrap gap-1.5">
      {entries.map(([group, share]) => (
        <li key={group}>
          <span className="tnum rounded-sm border border-line bg-paper-sunken px-1.5 py-0.5 text-xs text-ink-soft">
            {typeLabel(group)} {Math.round(share * 100)}%
          </span>
        </li>
      ))}
    </ul>
  );
}

function compositionOf(stops: Pick<RouteStopDetail, "categoryGroup">[]): [string, number][] {
  const counts = new Map<string, number>();
  for (const stop of stops) {
    counts.set(stop.categoryGroup, (counts.get(stop.categoryGroup) ?? 0) + 1);
  }
  const entries = [...counts.entries()].map(
    ([group, count]) => [group, count / stops.length] as [string, number],
  );
  entries.sort((a, b) => b[1] - a[1]);
  return entries;
}
