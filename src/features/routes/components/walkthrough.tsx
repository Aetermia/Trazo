"use client";

import Link from "next/link";
import { useEffect } from "react";
import { RouteMap } from "@/features/map";
import { logRouteEvent } from "@/features/ratings";
import { shouldLogEvent } from "../hooks/device-progress";
import { useWalkthrough } from "../hooks/use-walkthrough";
import { useGeolocation } from "../hooks/use-geolocation";
import { formatDuration } from "./format";
import { CompletedPanel } from "./completed-panel";
import { StopPanel } from "./stop-panel";
import type { RouteDetail } from "../types";

/**
 * Step-by-step walkthrough (SPEC v2 rule 12): full-screen map with a bottom
 * panel of stops. Marking stays on the device; the account is requested at
 * the end, to save the completion and rate.
 */
export function Walkthrough({ route, isLoggedIn }: { route: RouteDetail; isLoggedIn: boolean }) {
  const walk = useWalkthrough(route.slug, route.stops, route.version);
  const current = walk.currentStop;
  const target = current ? { lat: current.placeLat, lng: current.placeLng } : null;
  const geo = useGeolocation(target);

  useEffect(() => {
    // Once per device and route version: reloads must not inflate metrics.
    if (shouldLogEvent(route.routeId, "started", route.version)) {
      void logRouteEvent({ routeId: route.routeId, event: "started" });
    }
  }, [route.routeId, route.version]);

  return (
    <div className="relative flex h-dvh flex-col">
      <DebugChip walk={walk} geo={geo} />
      <div className="relative min-h-0 flex-1">
        <RouteMap stops={mapStops(route)} fill currentPosition={current?.position} />
        <Header route={route} />
      </div>
      {walk.state.phase === "completed" ? (
        <CompletedPanel route={route} isLoggedIn={isLoggedIn} />
      ) : (
        <BottomPanel>
          <StopPanel route={route} walk={walk} geo={geo} />
        </BottomPanel>
      )}
    </div>
  );
}

/** Temporary diagnostics (?debug=1): surfaces walk state and any JS error on screen. */
function DebugChip({ walk, geo }: { walk: ReturnType<typeof useWalkthrough>; geo: { error: string | null; distanceMeters: number | null } }) {
  useEffect(() => {
    const report = (label: string, detail: string): void => {
      document.title = `TRAZO-ERR: ${label}: ${detail}`.slice(0, 120);
    };
    const onError = (event: ErrorEvent): void => report("error", event.message);
    const onRejection = (event: PromiseRejectionEvent): void => report("rejection", String(event.reason));
    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onRejection);
    return () => {
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onRejection);
    };
  }, []);

  if (typeof window === "undefined" || !window.location.search.includes("debug=1")) return null;
  const phase = walk.state.phase === "completed" ? "completado" : `parada ${walk.state.index + 1}`;
  const geoText = geo.error !== null ? `geo:${geo.error}` : `dist:${geo.distanceMeters ?? "?"}m`;
  return (
    <div className="fixed left-2 top-2 z-[1001] rounded-sm bg-black/80 px-2 py-1 text-xs text-white" data-testid="debug-chip">
      fase: {phase} · marcadas: {walk.marked.size} · {geoText}
    </div>
  );
}

function mapStops(route: RouteDetail) {
  return route.stops.map((stop) => ({
    position: stop.position,
    lat: stop.placeLat,
    lng: stop.placeLng,
    name: stop.placeName,
  }));
}

function Header({ route }: { route: RouteDetail }) {
  return (
    <div className="absolute left-3 top-3 z-[1000] rounded-sm border border-line bg-paper-raised px-3 py-2 shadow-[0_2px_8px_rgba(28,27,24,0.2)]">
      <Link href={`/tandil/${route.slug}`} className="font-display text-sm font-semibold">
        ← {route.title}
      </Link>
      <p className="tnum text-xs text-ink-soft">
        {route.stopsCount} paradas · ≈ {formatDuration(route.totalMinutes)}
      </p>
    </div>
  );
}

function BottomPanel({ children }: { children: React.ReactNode }) {
  // The single allowed elevation of the design system (SPEC section 7).
  return (
    <div className="relative rounded-t-sm border-t border-line bg-paper-raised p-4 pb-6 shadow-[0_-4px_24px_rgba(28,27,24,0.18)]">
      {children}
    </div>
  );
}
