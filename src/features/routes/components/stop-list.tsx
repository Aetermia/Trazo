import { legMinutesBetween } from "../domain";
import { formatDuration } from "./format";
import type { RouteStopDetail } from "../types";

/** Ordered stops with numbered circles, stay time, notes and each leg between them. */
export function StopList({ stops }: { stops: RouteStopDetail[] }) {
  return (
    <ol className="flex flex-col gap-2">
      {stops.map((stop, index) => (
        <li key={stop.stopId}>
          {index > 0 ? <Leg from={stops[index - 1]} to={stop} /> : null}
          <StopItem stop={stop} />
        </li>
      ))}
    </ol>
  );
}

function StopItem({ stop }: { stop: RouteStopDetail }) {
  return (
    <div className="flex gap-3 rounded-sm bg-paper-raised p-4 shadow-soft">
      <span
        className="tnum mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent text-sm font-semibold text-accent-ink"
        aria-hidden="true"
      >
        {stop.position}
      </span>
      <div className="min-w-0">
        <p className="font-medium">{stop.placeName}</p>
        <p className="tnum text-sm text-ink-soft">
          Quedate {stop.stayMinutes} min{stop.address ? ` · ${stop.address}` : ""}
        </p>
        {stop.note ? <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">{stop.note}</p> : null}
      </div>
    </div>
  );
}

function Leg({ from, to }: { from: RouteStopDetail; to: RouteStopDetail }) {
  const minutes = legMinutesBetween(
    { lat: from.placeLat, lng: from.placeLng },
    { lat: to.placeLat, lng: to.placeLng },
    to.legMode,
  );
  return (
    <p className="tnum flex items-center gap-2 py-1.5 pl-6 text-xs text-ink-faint">
      <span className="h-4 border-l-2 border-dashed border-accent/40" aria-hidden="true" />
      ≈ {formatDuration(minutes)} {to.legMode === "drive" ? "en auto" : "a pie"}
    </p>
  );
}
