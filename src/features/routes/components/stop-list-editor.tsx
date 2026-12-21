"use client";

import type { EditorStop } from "./editor-types";
import { legSuggestsDrive } from "./editor-summary";
import { DriveHint, StopControls } from "./stop-controls";

interface StopListEditorProps {
  stops: EditorStop[];
  onMove: (index: number, direction: -1 | 1) => void;
  onUpdate: (index: number, patch: Partial<EditorStop>) => void;
  onRemove: (index: number) => void;
}

/** The ordered list of stops with reorder, minutes, notes and removal. */
export function StopListEditor({ stops, onMove, onUpdate, onRemove }: StopListEditorProps) {
  if (stops.length === 0) {
    return (
      <p className="rounded-sm border border-line bg-paper-raised p-4 text-sm text-ink-soft">
        Todavía no hay paradas. Buscá lugares y agregalos al recorrido.
      </p>
    );
  }
  return (
    <ol className="flex flex-col gap-2">
      {stops.map((stop, index) => (
        <EditorStopCard
          key={stop.placeId}
          index={index}
          total={stops.length}
          stop={stop}
          previous={stops[index - 1]}
          onMove={onMove}
          onUpdate={onUpdate}
          onRemove={onRemove}
        />
      ))}
    </ol>
  );
}

function EditorStopCard({
  index,
  total,
  stop,
  previous,
  onMove,
  onUpdate,
  onRemove,
}: {
  index: number;
  total: number;
  stop: EditorStop;
  previous: EditorStop | undefined;
  onMove: (index: number, direction: -1 | 1) => void;
  onUpdate: (index: number, patch: Partial<EditorStop>) => void;
  onRemove: (index: number) => void;
}) {
  return (
    <li className="flex flex-col gap-2 rounded-sm border border-line bg-paper-raised p-3">
      <div className="flex items-center justify-between gap-2">
        <StopBadge index={index} name={stop.placeName} reports={stop.reportsCount ?? 0} />
        <StopControls index={index} total={total} onMove={onMove} onRemove={onRemove} />
      </div>
      <StopFields stop={stop} index={index} onUpdate={(patch) => onUpdate(index, patch)} />
      {legSuggestsDrive(previous, stop) ? <DriveHint onAccept={() => onUpdate(index, { legMode: "drive" })} /> : null}
    </li>
  );
}

function StopBadge({ index, name, reports }: { index: number; name: string; reports: number }) {
  return (
    <span className="flex items-center gap-2 text-sm font-medium">
      <span className="tnum flex h-6 w-6 items-center justify-center rounded-full border border-accent text-xs font-semibold">
        {index + 1}
      </span>
      {name}
      {reports > 0 ? (
        <span className="tnum rounded-sm border border-accent px-1.5 py-0.5 text-xs text-accent">
          {reports} reporte{reports > 1 ? "s" : ""}
        </span>
      ) : null}
    </span>
  );
}

function StopFields({
  stop,
  index,
  onUpdate,
}: {
  stop: EditorStop;
  index: number;
  onUpdate: (patch: Partial<EditorStop>) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <LegModeSelect
        value={stop.legMode}
        disabled={index === 0}
        onUpdate={onUpdate}
      />
      <MinutesInput value={stop.stayMinutes} onUpdate={onUpdate} />
      <NoteInput value={stop.note} onUpdate={onUpdate} />
    </div>
  );
}

/** How the leg INTO this stop is done (S4); the first stop has no leg. */
function LegModeSelect({
  value,
  disabled,
  onUpdate,
}: {
  value: EditorStop["legMode"];
  disabled: boolean;
  onUpdate: (patch: Partial<EditorStop>) => void;
}) {
  return (
    <label className="flex items-center gap-1 text-xs text-ink-soft">
      Tramo
      <select
        value={value}
        disabled={disabled}
        onChange={(event) => onUpdate({ legMode: event.target.value as EditorStop["legMode"] })}
        className="h-9 rounded-sm border border-line px-2 text-sm disabled:opacity-50"
      >
        <option value="walk">a pie</option>
        <option value="drive">en auto</option>
      </select>
    </label>
  );
}

function MinutesInput({ value, onUpdate }: { value: number; onUpdate: (patch: { stayMinutes?: number }) => void }) {
  return (
    <label className="flex items-center gap-2 text-xs text-ink-soft">
      Minutos
      <input
        type="number"
        min={5}
        max={480}
        step={5}
        value={value}
        onChange={(event) => onUpdate({ stayMinutes: Number(event.target.value) })}
        className="tnum h-9 w-20 rounded-sm border border-line px-2 text-sm"
      />
    </label>
  );
}

function NoteInput({ value, onUpdate }: { value: string; onUpdate: (patch: { note?: string }) => void }) {
  return (
    <input
      placeholder="Nota del autor (opcional)"
      value={value}
      maxLength={1000}
      onChange={(event) => onUpdate({ note: event.target.value })}
      className="h-9 flex-1 rounded-sm border border-line px-2 text-sm"
    />
  );
}
