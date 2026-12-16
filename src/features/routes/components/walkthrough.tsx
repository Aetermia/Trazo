"use client";

import Link from "next/link";
import { useEffect } from "react";
import { RouteMap } from "@/features/map";
import { logRouteEvent } from "@/features/ratings";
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
    void logRouteEvent({ routeId: route.routeId, event: "started" });
  }, [route.routeId]);

  return (
    <div className="relative min-h-dvh">
      <RouteMap stops={mapStops(route)} height={400} />
      <Header route={route} />
      {walk.state.phase === "completed" ? (
        <CompletedPanel route={route} isLoggedIn={isLoggedIn} />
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
