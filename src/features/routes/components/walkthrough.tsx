"use client";

import Link from "next/link";
import { RouteMap } from "@/features/map";
import { useWalkthrough } from "../hooks/use-walkthrough";
import { useGeolocation } from "../hooks/use-geolocation";
import { formatDuration } from "./format";
import { CompletedPanel } from "./completed-panel";
import { StopPanel } from "./stop-panel";
import type { RouteDetail } from "../types";

/**
 * Step-by-step walkthrough (SPEC section 2.11): full-screen map with a bottom
 * panel of stops. Usable without login; marking and rating require it and
 * show a non-blocking hint.
 */
export function Walkthrough({ route }: { route: RouteDetail }) {
  const walk = useWalkthrough(route.stops, []);
  const current = walk.currentStop;
  const target = current ? { lat: current.placeLat, lng: current.placeLng } : null;
  const geo = useGeolocation(target);

  return (
    <div className="relative min-h-dvh">
      <RouteMap stops={mapStops(route)} height={400} />
      <Header route={route} />
      {walk.state.phase === "completed" ? (
        <CompletedPanel route={route} />
      ) : (
        <BottomPanel>
          <StopPanel
            route={route}
            walk={walk}
            distanceMeters={geo.distanceMeters}
            geoError={geo.error}
          />
        </BottomPanel>
      )}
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
    <div className="absolute left-3 top-3 rounded-sm border border-line bg-paper-raised px-3 py-2 shadow-[0_2px_8px_rgba(28,27,24,0.2)]">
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
    <div className="fixed inset-x-0 bottom-0 rounded-t-md border-t border-line bg-paper-raised p-4 pb-6 shadow-[0_-4px_24px_rgba(28,27,24,0.18)]">
      {children}
    </div>
  );
}
