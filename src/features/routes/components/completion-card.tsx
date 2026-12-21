"use client";

import { useState } from "react";
import Link from "next/link";
import { logRouteEvent } from "@/features/ratings";
import { formatDuration } from "./format";
import type { RouteDetail } from "../types";

/** Completion card (S9): what was walked, share the link and the story image. */
export function CompletionCard({ route, rating, note }: { route: RouteDetail; rating: number | null; note?: string }) {
  const path = `/${route.citySlug}/${route.slug}`;
  return (
    <div className="mt-5 rounded-sm bg-paper p-5 text-left shadow-soft">
      <p className="text-xs font-medium tracking-wide text-accent uppercase">Completé este recorrido</p>
      <p className="font-display mt-1 text-xl font-semibold">{route.title}</p>
      <p className="tnum mt-1 text-sm text-ink-soft">
        {route.stopsCount} paradas · ≈ {formatDuration(route.totalMinutes)}
        {rating ? ` · ${"★".repeat(rating)}` : ""}
      </p>
      {note ? <p className="mt-2 text-xs text-ink-soft">{note}</p> : null}
      <div className="mt-4 flex flex-wrap gap-2">
        <ShareButton route={route} path={path} />
        <a
          href={`${path}/story`}
          download={`trazo-${route.slug}.png`}
          onClick={() => void logRouteEvent({ routeId: route.routeId, event: "shared" })}
          className="inline-flex min-h-11 items-center rounded-full border border-line-strong bg-paper-raised px-4 text-sm font-medium hover:border-accent"
        >
          Imagen para story
        </a>
        <Link href={path} className="inline-flex min-h-11 items-center rounded-full px-4 text-sm text-ink-soft hover:bg-paper-sunken">
          Volver a la ficha
        </Link>
      </div>
    </div>
  );
}

/** Shares the route LINK (not the image); counts a share only when it happened. */
function ShareButton({ route, path }: { route: RouteDetail; path: string }) {
  const [label, setLabel] = useState("Compartir");

  async function share() {
    const url = `${location.origin}${path}`;
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title: route.title, text: `Recorrí "${route.title}" con Trazo`, url });
        void logRouteEvent({ routeId: route.routeId, event: "shared" });
      } catch {
        // The share sheet was cancelled: nothing was shared.
      }
      return;
    }
    await navigator.clipboard?.writeText(url);
    void logRouteEvent({ routeId: route.routeId, event: "shared" });
    setLabel("Link copiado");
  }

  return (
    <button type="button" onClick={() => void share()} className="inline-flex min-h-11 items-center rounded-full bg-accent px-5 text-sm font-medium text-accent-ink shadow-soft">
      {label}
    </button>
  );
}
