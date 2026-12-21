"use client";

import { calculateTotalMinutes, routeModeOf, suggestsDrive } from "../domain";
import { formatDuration } from "./format";
import type { EditorState, EditorStop } from "./editor-types";

const MODE_LABEL = { walk: "a pie", drive: "en auto", mixed: "combinado" } as const;

/** Live preview: real total (stay + every leg in its mode) and suggested mode. */
export function EditorSummary({ state }: { state: EditorState }) {
  const located = state.stops.filter(hasCoords);
  if (located.length === 0) return null;
  const total = calculateTotalMinutes(
    located.map((stop) => ({ stayMinutes: stop.stayMinutes, lat: stop.lat, lng: stop.lng, legMode: stop.legMode })),
  );
  const suggested = routeModeOf(located.slice(1).map((stop) => stop.legMode));
  return (
    <div className="rounded-sm border border-line bg-paper-sunken/60 p-4 text-sm">
      <p className="tnum">
        <span className="font-medium">Duración estimada:</span> ≈ {formatDuration(total)}
      </p>
      <p className="mt-1 text-ink-soft">
        Por los tramos, el modo sugerido es <strong>{MODE_LABEL[suggested]}</strong>
        {suggested !== state.mode ? " (podés dejar el que elegiste)." : "."}
      </p>
    </div>
  );
}

/** "This leg is over 1.5 km": suggest driving it (SPEC v2 2.3). */
export function legSuggestsDrive(previous: EditorStop | undefined, stop: EditorStop): boolean {
  if (!previous || !hasCoords(previous) || !hasCoords(stop)) return false;
  return stop.legMode === "walk" && suggestsDrive(previous, stop);
}

function hasCoords(stop: EditorStop): stop is EditorStop & { lat: number; lng: number } {
  return typeof stop.lat === "number" && typeof stop.lng === "number";
}
