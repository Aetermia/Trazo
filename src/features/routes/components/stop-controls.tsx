"use client";

export function StopControls({
  index,
  total,
  onMove,
  onRemove,
}: {
  index: number;
  total: number;
  onMove: (index: number, direction: -1 | 1) => void;
  onRemove: (index: number) => void;
}) {
  return (
    <div className="flex gap-1">
      <ReorderButton label="Subir" disabled={index === 0} onClick={() => onMove(index, -1)} />
      <ReorderButton label="Bajar" disabled={index === total - 1} onClick={() => onMove(index, 1)} />
      <QuitarButton onClick={() => onRemove(index)} />
    </div>
  );
}

export function DriveHint({ onAccept }: { onAccept: () => void }) {
  return (
    <p className="flex flex-wrap items-center gap-2 text-xs text-ink-soft">
      Este tramo supera 1,5 km: te sugerimos hacerlo en auto.
      <button type="button" onClick={onAccept} className="rounded-full border border-accent px-3 py-1 text-accent">
        Pasar a en auto
      </button>
    </p>
  );
}

function ReorderButton({ label, disabled, onClick }: { label: string; disabled: boolean; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} aria-label={label} className="min-h-11 min-w-11 rounded-full border border-line text-sm disabled:opacity-30">
      {label === "Subir" ? "↑" : "↓"}
    </button>
  );
}

function QuitarButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="min-h-11 px-2 text-sm text-accent hover:underline">
      Quitar
    </button>
  );
}
