import type { RouteStopDetail } from "../types";

interface StopListProps {
  stops: RouteStopDetail[];
}

/** Ordered stop list with numbered circles, times and author notes. */
export function StopList({ stops }: StopListProps) {
  return (
    <ol className="flex flex-col">
      {stops.map((stop) => (
        <li key={stop.stopId} className="flex gap-3 border-b border-line py-3 last:border-b-0">
          <span
            className="tnum mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-accent bg-paper text-sm font-semibold"
            aria-hidden="true"
          >
            {stop.position}
          </span>
          <div className="min-w-0">
            <p className="font-medium">{stop.placeName}</p>
            <p className="tnum text-sm text-ink-soft">
              {stop.stayMinutes} min{stop.address ? ` · ${stop.address}` : ""}
            </p>
            {stop.note ? (
              <p className="mt-1 text-sm leading-relaxed text-ink-soft">{stop.note}</p>
            ) : null}
          </div>
        </li>
      ))}
    </ol>
  );
}
