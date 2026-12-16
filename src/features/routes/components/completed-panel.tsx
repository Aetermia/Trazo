"use client";

import { useState } from "react";
import Link from "next/link";
import { saveRouteCompletion } from "@/features/ratings";
import { idb } from "@/features/offline";
import { Button } from "@/shared/ui";
import { formatDuration } from "./format";
import { clearProgress } from "../hooks/device-progress";
import type { RouteDetail } from "../types";

/**
 * Completion screen (SPEC v2 rule 7): first the account (Google or 6-digit
 * code), then the single route rating. Without connection the save is queued
 * in IndexedDB and flushed when the network returns.
 */
export function CompletedPanel({
  route,
  isLoggedIn,
}: {
  route: RouteDetail;
  isLoggedIn: boolean;
}) {
  return (
    <div className="fixed inset-x-0 bottom-0 rounded-t-md border-t border-line bg-paper-raised p-6 pb-8 text-center shadow-[0_-4px_24px_rgba(28,27,24,0.18)]">
      <p className="font-display text-xl font-semibold">¡Recorrido completado!</p>
      <p className="tnum mt-1 text-sm text-ink-soft">
        {route.stopsCount} paradas · ≈ {formatDuration(route.totalMinutes)} en total
      </p>
      {isLoggedIn ? <RatingForm route={route} /> : <LoginFirst />}
    </div>
  );
}

function LoginFirst() {
  return (
    <div className="mt-4">
      <p className="text-sm text-ink-soft">
        Guardá tu completado y valorá el recorrido: necesitás una cuenta.
      </p>
      <Link
        href="/ingresar"
        className="mt-3 inline-flex min-h-11 items-center justify-center rounded-sm border border-accent bg-accent px-4 font-medium text-accent-ink"
      >
        Ingresar para guardar
      </Link>
    </div>
  );
}

function RatingForm({ route }: { route: RouteDetail }) {
  const [rating, setRating] = useState<number | null>(null);
  const [wouldRecommend, setWouldRecommend] = useState(true);
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error">("idle");

  async function save() {
    if (rating === null) return;
    setState("saving");
    const saved = await persistCompletion(route, { rating, wouldRecommend });
    setState(saved);
  }

  if (state === "saved") return <SavedNotice route={route} />;

  return (
    <div className="mt-4 text-left">
      <RatingPicker rating={rating} onPick={setRating} />
      <RecommendToggle checked={wouldRecommend} onChange={setWouldRecommend} />
      {state === "error" ? (
        <p className="mt-2 text-sm text-red-800" role="alert">
          No pudimos guardar tu valoración. Probá de nuevo.
        </p>
      ) : null}
      <Button className="mt-3 w-full" onClick={save} disabled={rating === null || state === "saving"}>
        {state === "saving" ? "Guardando…" : "Guardar valoración"}
      </Button>
    </div>
  );
}

type SaveState = "idle" | "saving" | "saved" | "error";

/** Saves the completion; offline or unauthorized falls back to the IDB queue. */
async function persistCompletion(
  route: RouteDetail,
  input: { rating: number; wouldRecommend: boolean },
): Promise<SaveState> {
  const completion = {
    routeId: route.routeId,
    routeVersion: route.version,
    stopIds: route.stops.map((stop) => stop.stopId),
    ...input,
  };
  let outcome: Awaited<ReturnType<typeof saveRouteCompletion>> | null = null;
  try {
    outcome = await saveRouteCompletion(completion);
  } catch {
    // network failure: queue below
  }
  if (outcome?.ok) {
    clearProgress(route.slug);
    return "saved";
  }
  if (!outcome || outcome.error === "unauthorized") {
    await queueForSync(route.slug, completion);
    clearProgress(route.slug);
    return "saved";
  }
  return "error";
}

async function queueForSync(
  slug: string,
  input: { routeId: string; routeVersion: number; stopIds: string[]; rating: number; wouldRecommend: boolean },
): Promise<void> {
  await idb.queueCompletion({ key: `route:${slug}`, ...input });
}

function RatingPicker({
  rating,
  onPick,
}: {
  rating: number | null;
  onPick: (value: number) => void;
}) {
  return (
    <>
      <p className="text-sm font-medium">¿Cómo te fue? Puntualo de 1 a 5</p>
      <div className="mt-2 flex gap-1" role="group" aria-label="Puntuación del 1 al 5">
        {[1, 2, 3, 4, 5].map((value) => (
          <button
            key={value}
            type="button"
            aria-pressed={rating === value}
            onClick={() => onPick(value)}
            className={`tnum h-11 w-11 rounded-sm border text-sm ${
              rating === value ? "border-accent bg-accent text-accent-ink" : "border-line hover:border-accent"
            }`}
          >
            {value}
          </button>
        ))}
      </div>
    </>
  );
}

function RecommendToggle({
  checked,
  onChange,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="mt-3 flex items-center gap-2 text-sm">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="h-4 w-4 accent-[#B4501E]"
      />
      ¿Lo recomendarías?
    </label>
  );
}

function SavedNotice({ route }: { route: RouteDetail }) {
  return (
    <div className="mt-4">
      <p className="text-sm text-ink-soft">Tu valoración quedó guardada. ¡Gracias!</p>
      <Link
        href={`/tandil/${route.slug}`}
        className="mt-3 inline-flex min-h-11 items-center justify-center rounded-sm border border-line bg-transparent px-4 font-medium text-ink"
      >
        Volver a la ficha
      </Link>
    </div>
  );
}
