"use client";

import { useState } from "react";
import { reportPlace } from "@/features/places";
import { LoginHint } from "./login-hint";

const REASONS = [
  { value: "closed", label: "Cerrado" },
  { value: "moved", label: "Se mudó" },
  { value: "wrong_info", label: "Información errónea" },
  { value: "other", label: "Otro" },
] as const;

type ReportState = "form" | "sent" | "failed";
type SendOutcome = "sent" | "unauthorized" | "failed";

/** Report the current stop's place (SPEC section 2.10), login required. */
export function ReportPlaceForm({ placeId, placeName }: { placeId: string; placeName: string }) {
  const [open, setOpen] = useState(false);
  const toggle = () => setOpen((prev) => !prev);

  if (open) {
    return (
      <div className="mt-2 rounded-sm border border-line bg-paper-raised p-2">
        <ReportFlow placeId={placeId} placeName={placeName} />
      </div>
    );
  }
  return (
    <div className="mt-2">
      <button
        type="button"
        onClick={toggle}
        className="text-xs text-ink-faint underline underline-offset-2 hover:text-accent"
      >
        Reportar este lugar
      </button>
    </div>
  );
}

function ReportFlow({ placeId, placeName }: { placeId: string; placeName: string }) {
  const [state, setState] = useState<ReportState>("form");

  switch (state) {
    case "sent":
      return <p role="status" className="text-xs text-ink-soft">Reporte enviado. Gracias.</p>;
    case "failed":
      return <p role="status" className="text-xs text-ink-soft">No se pudo enviar el reporte.</p>;
    default:
      return <ReasonFields placeId={placeId} placeName={placeName} onOutcome={setState} />;
  }
}

interface ReasonFieldsProps {
  placeId: string;
  placeName: string;
  onOutcome: (state: ReportState) => void;
}

function ReasonFields({ placeId, placeName, onOutcome }: ReasonFieldsProps) {
  const [reason, setReason] = useState("closed");
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [denied, setDenied] = useState(false);

  async function submit() {
    setBusy(true);
    const outcome = await sendReport({ placeId, reason, comment });
    setBusy(false);
    if (outcome === "sent") onOutcome("sent");
    else if (outcome === "failed") onOutcome("failed");
    else setDenied(true);
  }

  return (
    <>
      <p className="text-xs font-medium">Reportar {placeName}</p>
      <ReasonRows reason={reason} setReason={setReason} comment={comment} setComment={setComment} />
      <div className="mt-1 flex items-center gap-2">
        <SendButton busy={busy} onSubmit={() => void submit()} />
      </div>
      {denied ? <LoginHint show /> : null}
    </>
  );
}

interface RowsProps {
  reason: string;
  setReason: (v: string) => void;
  comment: string;
  setComment: (v: string) => void;
}

function ReasonRows({ reason, setReason, comment, setComment }: RowsProps) {
  return (
    <>
      <div className="mt-1 flex flex-wrap gap-1">
        {REASONS.map((option) => (
          <ReasonChip
            key={option.value}
            label={option.label}
            selected={reason === option.value}
            onSelect={() => setReason(option.value)}
          />
        ))}
      </div>
      <input
        value={comment}
        onChange={(event) => setComment(event.target.value)}
        maxLength={500}
        placeholder="Detalle (opcional)"
        className="mt-1 h-9 w-full rounded-sm border border-line px-2 text-sm"
      />
    </>
  );
}

async function sendReport(input: {
  placeId: string;
  reason: string;
  comment: string;
}): Promise<SendOutcome> {
  const result = await reportPlace({
    placeId: input.placeId,
    reason: input.reason,
    comment: input.comment || undefined,
  });
  if (result.ok) return "sent";
  if (result.error === "unauthorized") return "unauthorized";
  return "failed";
}

function ReasonChip({ label, selected, onSelect }: { label: string; selected: boolean; onSelect: () => void }) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={`rounded-sm border px-2 py-1 text-xs ${selected ? "border-accent text-accent" : "border-line text-ink-soft"}`}
    >
      {label}
    </button>
  );
}

function SendButton({ busy, onSubmit }: { busy: boolean; onSubmit: () => void }) {
  return (
    <button
      type="button"
      onClick={onSubmit}
      disabled={busy}
      className="rounded-sm bg-accent px-3 py-1.5 text-xs font-medium text-paper hover:bg-accent-ink disabled:opacity-60"
    >
      {busy ? "Enviando…" : "Enviar reporte"}
    </button>
  );
}
