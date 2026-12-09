"use client";

import { useState } from "react";
import { completeStop } from "@/features/ratings";
import { Button, Tag } from "@/shared/ui";
import { LoginHint } from "./login-hint";
import { StopNav } from "./stop-nav";
import { formatDistance } from "./format-distance";
import type { RouteDetail } from "../types";
import type { useWalkthrough } from "../hooks/use-walkthrough";

type Walk = ReturnType<typeof useWalkthrough>;

interface StopPanelProps {
  route: RouteDetail;
  walk: Walk;
  distanceMeters: number | null;
  geoError: string | null;
}

/** Current stop panel: mark + rate (login required, non-blocking hint). */
export function StopPanel({ route, walk, distanceMeters, geoError }: StopPanelProps) {
  const stop = walk.currentStop;
  if (!stop) return null;

  return (
    <div>
      <StopHeading stop={stop} distanceMeters={distanceMeters} geoError={geoError} />
      {stop.note ? <p className="mt-2 text-sm text-ink-soft">{stop.note}</p> : null}
      <StopActions stopId={stop.stopId} marked={walk.marked.has(stop.stopId)} walk={walk} />
      <StopNav route={route} walk={walk} />
    </div>
  );
}

function StopHeading({
  stop,
  distanceMeters,
  geoError,
}: {
  stop: { position: number; placeName: string };
  distanceMeters: number | null;
  geoError: string | null;
}) {
  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="tnum flex h-7 w-7 items-center justify-center rounded-full border border-accent bg-paper text-sm font-semibold">
            {stop.position}
          </span>
          <p className="font-medium">{stop.placeName}</p>
        </div>
        {distanceMeters !== null ? (
          <Tag><span className="tnum">{formatDistance(distanceMeters)}</span></Tag>
        ) : null}
      </div>
      {distanceMeters === null && !geoError ? (
        <p className="mt-1 text-xs text-ink-faint">
          Activá la ubicación para ver la distancia a esta parada (solo ayuda a orientarte).
        </p>
      ) : null}
    </div>
  );
}

function StopActions({ stopId, marked, walk }: { stopId: string; marked: boolean; walk: Walk }) {
  const [hint, setHint] = useState(false);
  const [busy, setBusy] = useState(false);

  async function mark(rating?: number) {
    setBusy(true);
    const result = await completeStop({ stopId, rating });
    setBusy(false);

    if (result.ok) {
      walk.mark(stopId);
      return;
    }
    if (result.error === "unauthorized") setHint(true);
  }

  return (
    <div className="mt-3">
      {marked ? (
        <p className="tnum text-sm text-accent">✓ Parada marcada como visitada</p>
      ) : (
        <MarkButtons mark={mark} busy={busy} />
      )}
      <LoginHint show={hint} />
      <p className="mt-1 text-xs text-ink-faint">
        Puntuar y marcar requieren sesión; el recorrido se puede seguir viendo sin login.
      </p>
    </div>
  );
}

function MarkButtons({ mark, busy }: { mark: (rating?: number) => void; busy: boolean }) {
  const [open, setOpen] = useState(false);

  if (open) return <RateGroup onRate={mark} />;

  return (
    <div className="flex flex-wrap gap-2">
      <Button onClick={() => mark()} disabled={busy} variant="secondary">
        Marcar como visitada
      </Button>
      <Button onClick={() => setOpen(true)} disabled={busy} variant="secondary">
        Puntuar
      </Button>
    </div>
  );
}

function RateGroup({ onRate }: { onRate: (rating: number) => void }) {
  return (
    <div className="flex gap-1" role="group" aria-label="Puntuación del 1 al 5">
      {[1, 2, 3, 4, 5].map((value) => (
        <button
          key={value}
          type="button"
          onClick={() => onRate(value)}
          className="tnum h-11 w-11 rounded-sm border border-line text-sm hover:border-accent"
        >
          {value}
        </button>
      ))}
    </div>
  );
}
