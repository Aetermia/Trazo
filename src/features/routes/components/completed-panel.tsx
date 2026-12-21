"use client";

import { useState } from "react";
import Link from "next/link";
import { saveRouteCompletion } from "@/features/ratings";
import { idb } from "@/features/offline";
import { Button } from "@/shared/ui";
import { formatDuration } from "./format";
import { RatingPicker, RecommendToggle } from "./rating-controls";
import { CompletionCard } from "./completion-card";
import { clearProgress } from "../hooks/device-progress";
import type { RouteDetail } from "../types";

type SaveState = "idle" | "saving" | "saved" | "queued" | "expired" | "own_route" | "error";

/**
 * Completion screen (SPEC v2 rule 7): first the account (Google or 6-digit
 * code), then save the walk with an optional single rating. Without
 * connection the save is queued in IndexedDB and flushed when it returns.
 */
export function CompletedPanel({ route, isLoggedIn }: { route: RouteDetail; isLoggedIn: boolean }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-[1000] max-h-[85dvh] overflow-y-auto rounded-t-3xl bg-paper-raised p-6 pb-8 text-center shadow-[0_-8px_32px_rgba(31,29,26,0.16)]">
      <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-paper-sunken" aria-hidden="true" />
      <p className="font-display mt-1 text-2xl font-semibold">¡Recorrido completado!</p>
      <p className="tnum mt-1 text-sm text-ink-soft">
        {route.stopsCount} paradas · ≈ {formatDuration(route.totalMinutes)} en total
      </p>
      {isLoggedIn ? <RatingForm route={route} /> : <LoginFirst route={route} />}
    </div>
  );
}

function LoginFirst({ route }: { route: RouteDetail }) {
  return (
    <div className="mt-4">
      <p className="text-sm text-ink-soft">Ingresá para guardar tu completado y contarnos qué te pareció.</p>
      <Link
        href={`/ingresar?next=${encodeURIComponent(`/recorrer/${route.slug}`)}`}
        className="mt-3 inline-flex min-h-12 items-center justify-center rounded-full bg-accent px-6 font-medium text-accent-ink shadow-soft"
      >
        Ingresar para guardar
      </Link>
      <p className="mt-2 text-xs text-ink-faint">Tu avance queda en el celular mientras tanto.</p>
      <CompletionCard route={route} rating={null} />
    </div>
  );
}

function RatingForm({ route }: { route: RouteDetail }) {
  const [rating, setRating] = useState<number | null>(null);
  const [wouldRecommend, setWouldRecommend] = useState(true);
  const [state, setState] = useState<SaveState>("idle");

  async function save() {
    setState("saving");
    setState(await persistCompletion(route, { rating: rating ?? undefined, wouldRecommend }));
  }

  if (state === "saved" || state === "queued") {
    return <CompletionCard route={route} rating={rating} note={state === "queued" ? QUEUED_NOTE : undefined} />;
  }

  return (
    <div className="mt-5 text-left">
      <RatingPicker rating={rating} onPick={setRating} />
      <RecommendToggle checked={wouldRecommend} onChange={setWouldRecommend} />
      <SaveFeedback state={state} slug={route.slug} />
      <Button className="mt-4 w-full" onClick={save} disabled={state === "saving"}>
        {state === "saving" ? "Guardando…" : "Guardar mi recorrido"}
      </Button>
    </div>
  );
}

const QUEUED_NOTE = "Sin conexión: lo guardamos en tu celular y se sube solo cuando vuelva la señal.";

function SaveFeedback({ state, slug }: { state: SaveState; slug: string }) {
  if (state === "expired") {
    return (
      <p className="mt-3 text-sm text-red-800" role="alert">
        Tu sesión venció.{" "}
        <Link href={`/ingresar?next=${encodeURIComponent(`/recorrer/${slug}`)}`} className="underline">
          Ingresá de nuevo
        </Link>{" "}
        y guardalo.
      </p>
    );
  }
  if (state === "own_route") return <p className="mt-3 text-sm text-ink-soft">Es tu propio recorrido: no hace falta valorarlo.</p>;
  if (state === "error") return <p className="mt-3 text-sm text-red-800" role="alert">No pudimos guardarlo. Probá de nuevo.</p>;
  return null;
}

/** Saves the completion; only a network failure falls back to the IDB queue. */
async function persistCompletion(
  route: RouteDetail,
  input: { rating?: number; wouldRecommend: boolean },
): Promise<SaveState> {
  const completion = { routeId: route.routeId, routeVersion: route.version, stopIds: route.stops.map((stop) => stop.stopId), ...input };
  try {
    const outcome = await saveRouteCompletion(completion);
    if (outcome.ok) {
      clearProgress(route.slug);
      return "saved";
    }
    if (outcome.error === "unauthorized") return "expired";
    return outcome.error === "own_route" ? "own_route" : "error";
  } catch {
    await idb.queueCompletion({ key: `route:${route.slug}`, ...completion, rating: input.rating, wouldRecommend: input.wouldRecommend });
    clearProgress(route.slug);
    return "queued";
  }
}
