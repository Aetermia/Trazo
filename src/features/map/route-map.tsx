"use client";

/* eslint-disable react-hooks/refs, react-hooks/immutability -- Leaflet is an
   imperative library: the map instance, its markers and its lifecycle live in
   refs mutated from effects, which is the documented integration pattern. */
import { useEffect, useRef } from "react";
import type { Map as LeafletMap, Marker } from "leaflet";
import "leaflet/dist/leaflet.css";
import "./route-map.css";
import { buildMap, numberIcon, type LeafletModule } from "./build-map";

export interface MapStop {
  position: number;
  lat: number;
  lng: number;
  name: string;
}

interface RouteMapProps {
  stops: MapStop[];
  height?: number;
  /** Stretch to the nearest positioned ancestor instead of a fixed height. */
  fill?: boolean;
  zoom?: number;
  /** Highlights this stop and pans to it when it changes (walkthrough). */
  currentPosition?: number;
}

interface MapRefs {
  containerRef: React.RefObject<HTMLDivElement | null>;
  mapRef: React.RefObject<LeafletMap | null>;
  markersRef: React.RefObject<Map<number, Marker>>;
  leafletRef: React.RefObject<LeafletModule | null>;
  currentPositionRef: React.RefObject<number | undefined>;
  prevCurrentRef: React.RefObject<number | undefined>;
  activeRef: React.RefObject<object | null>;
}

export function RouteMap({ stops, height = 380, fill = false, zoom = 14, currentPosition }: RouteMapProps) {
  // Rebuild only when the route content actually changes: callers pass fresh
  // array identities on every render (and GPS ticks re-render often), and a
  // map rebuild per render would re-request tiles until the tile server
  // rate-limits us into a gray map.
  const stopsKey = JSON.stringify(stops);
  const containerRef = useRouteMap(stopsKey, zoom, currentPosition);

  return (
    <div
      ref={containerRef}
      className={fill ? "route-map" : "route-map overflow-hidden rounded-sm border border-line shadow-soft"}
      style={fill ? { position: "absolute", inset: 0 } : { height }}
      role="img"
      aria-label="Mapa del recorrido con marcadores numerados; debajo tenés la lista de paradas."
    />
  );
}

function useRouteMap(stopsKey: string, zoom: number, currentPosition: number | undefined): React.RefObject<HTMLDivElement | null> {
  const refs: MapRefs = {
    containerRef: useRef<HTMLDivElement>(null),
    mapRef: useRef<LeafletMap | null>(null),
    markersRef: useRef<Map<number, Marker>>(new Map()),
    leafletRef: useRef<LeafletModule | null>(null),
    currentPositionRef: useRef<number | undefined>(undefined),
    prevCurrentRef: useRef<number | undefined>(undefined),
    activeRef: useRef<object | null>(null),
  };

  useMapBuild(refs, { stopsKey, zoom, currentPosition });
  useCurrentMarker(refs, currentPosition);
  return refs.containerRef;
}

function useMapBuild(
  refs: MapRefs,
  config: { stopsKey: string; zoom: number; currentPosition: number | undefined },
): void {
  useEffect(() => {
    const token = {};
    refs.activeRef.current = token;
    void mountMap(refs, token, config);
    return () => {
      refs.activeRef.current = null;
      unmountMap(refs);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- refs are stable; the content key drives rebuilds
  }, [config.stopsKey, config.zoom]);
}

/** Builds the Leaflet map unless a newer effect run superseded this one. */
async function mountMap(
  refs: MapRefs,
  token: object,
  config: { stopsKey: string; zoom: number; currentPosition: number | undefined },
): Promise<void> {
  const L = await import("leaflet");
  const container = refs.containerRef.current;
  if (refs.activeRef.current !== token || !container) return;
  refs.currentPositionRef.current = config.currentPosition;
  const built = buildMap(L, {
    container,
    stops: JSON.parse(config.stopsKey) as MapStop[],
    zoom: config.zoom,
    currentPosition: config.currentPosition,
  });
  if (!built || refs.activeRef.current !== token) {
    built?.map.remove();
    return;
  }
  refs.mapRef.current = built.map;
  refs.markersRef.current = built.markers;
  refs.leafletRef.current = L;
  refs.prevCurrentRef.current = config.currentPosition;
}

function unmountMap(refs: MapRefs): void {
  refs.mapRef.current?.remove();
  refs.mapRef.current = null;
  refs.markersRef.current = new Map();
}

function useCurrentMarker(refs: MapRefs, currentPosition: number | undefined): void {
  useEffect(() => {
    const L = refs.leafletRef.current;
    const map = refs.mapRef.current;
    if (!L || !map || refs.markersRef.current.size === 0) return;
    refs.markersRef.current.forEach((marker, position) => {
      marker.setIcon(numberIcon(L, position, position === currentPosition));
    });
    const previous = refs.prevCurrentRef.current;
    if (currentPosition !== undefined && previous !== undefined && previous !== currentPosition) {
      const marker = refs.markersRef.current.get(currentPosition);
      if (marker) map.panTo(marker.getLatLng(), { animate: true });
    }
    refs.prevCurrentRef.current = currentPosition;
  }, [currentPosition, refs]);
}
