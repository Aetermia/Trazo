"use client";

import { ReportPlaceForm } from "./report-place-form";
import { Button, Tag } from "@/shared/ui";
import { StopNav } from "./stop-nav";
import { formatDistance } from "./format-distance";
import type { RouteDetail } from "../types";
import type { useWalkthrough } from "../hooks/use-walkthrough";

type Walk = ReturnType<typeof useWalkthrough>;

interface StopPanelProps {
  route: RouteDetail;
  walk: Walk;
  geo: { distanceMeters: number | null; error: string | null };
}

/** Current stop panel: mark and like stay on the device (SPEC v2 rule 6). */
export function StopPanel({ route, walk, geo }: StopPanelProps) {
  const { distanceMeters, error: geoError } = geo;
  const stop = walk.currentStop;
  if (!stop) return null;

  return (
    <div>
      <StopHeading stop={stop} distanceMeters={distanceMeters} geoError={geoError} />
      {stop.note ? <p className="mt-2 text-sm text-ink-soft">{stop.note}</p> : null}
      <ReportPlaceForm placeId={stop.placeId} placeName={stop.placeName} />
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
          <span className="tnum flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent text-sm font-semibold text-accent-ink">
            {stop.position}
          </span>
          <p className="font-display text-lg leading-tight font-semibold">{stop.placeName}</p>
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

function StopActions({
  stopId,
  marked,
  walk,
}: {
  stopId: string;
  marked: boolean;
  walk: Walk;
}) {
  return (
    <div className="mt-3">
      <MarkButtons stopId={stopId} marked={marked} walk={walk} />
      <p className="mt-1 text-xs text-ink-faint">
        Se guarda en tu celular: sin cuenta y sin conexión.
      </p>
    </div>
  );
}

function MarkButtons({
  stopId,
  marked,
  walk,
}: {
  stopId: string;
  marked: boolean;
  walk: Walk;
}) {
  if (marked) {
    return (
      <div className="flex items-center justify-between gap-2">
        <p className="tnum rounded-full bg-leaf-soft px-3 py-1.5 text-sm font-medium text-leaf">Visitada</p>
        <LikeButton liked={walk.liked.has(stopId)} onToggle={() => walk.toggleLike(stopId)} />
      </div>
    );
  }

  return (
    <div className="flex flex-wrap gap-2">
      <Button onClick={() => walk.mark(stopId)} className="flex-1">
        Marcar como visitada
      </Button>
      <LikeButton liked={walk.liked.has(stopId)} onToggle={() => walk.toggleLike(stopId)} />
    </div>
  );
}

function LikeButton({ liked, onToggle }: { liked: boolean; onToggle: () => void }) {
  return (
    <Button variant="secondary" aria-pressed={liked} onClick={onToggle} className={liked ? "border-accent bg-accent-soft text-accent" : ""}>
      {liked ? "Te gustó" : "Me gustó"}
    </Button>
  );
}
