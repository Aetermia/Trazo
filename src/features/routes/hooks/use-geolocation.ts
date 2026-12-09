"use client";

import { useEffect, useState } from "react";
import { distanceMeters as metersBetween } from "@/shared/lib/geo";
import type { LatLng } from "@/shared/types";

export interface GeoState {
  position: LatLng | null;
  error: string | null;
}

interface WatchResult {
  coords: LatLng | null;
  error: string | null;
}

/**
 * Optional geolocation: only to show distance to the next stop, never to
 * verify visits (SPEC section 2.11). Subscribes to the platform watch API;
 * state changes only in its callbacks.
 */
export function useGeolocation(
  target: LatLng | null,
): GeoState & { distanceMeters: number | null } {
  const [watch, setWatch] = useState<WatchResult>({ coords: null, error: null });
  const [supported, setSupported] = useState(true);

  useWatch(setSupported, setWatch);

  if (!supported) return { position: null, error: "unavailable", distanceMeters: null };

  const distance =
    watch.coords && target ? Math.round(metersBetween(watch.coords, target)) : null;

  return { position: watch.coords, error: watch.error, distanceMeters: distance };
}

/** Subscribes to the geolocation watch; cleans up on unmount. */
function useWatch(
  setSupported: (value: boolean) => void,
  setWatch: (result: WatchResult) => void,
) {
  useEffect(() => {
    if (!("geolocation" in navigator)) {
      setSupported(false);
      return;
    }

    const watchId = navigator.geolocation.watchPosition(
      (position) =>
        setWatch({
          coords: { lat: position.coords.latitude, lng: position.coords.longitude },
          error: null,
        }),
      (error) =>
        setWatch({ coords: null, error: error.code === 1 ? "denied" : "unavailable" }),
      { enableHighAccuracy: false, maximumAge: 10_000 },
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, [setSupported, setWatch]);
}
