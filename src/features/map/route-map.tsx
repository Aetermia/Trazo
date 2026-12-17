"use client";

import { useEffect, useRef } from "react";
import type { LayerGroup, Map as LeafletMap, Marker } from "leaflet";
import "leaflet/dist/leaflet.css";
import "./route-map.css";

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

/**
 * Full map with numbered divIcon markers on a low-saturation base
 * (SPEC section 7). Client-side only (SPEC 15). Tiles come from MapTiler
 * when a real key exists, OSM tiles otherwise (placeholder, see DECISIONS).
 */
export function RouteMap({ stops, height = 380, fill = false, zoom = 14, currentPosition }: RouteMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const markersRef = useRef<Map<number, Marker>>(new Map());
  const leafletRef = useRef<LeafletModule | null>(null);
  const currentPositionRef = useRef(currentPosition);
  const prevCurrentRef = useRef<number | undefined>(undefined);
  currentPositionRef.current = currentPosition;
  // Rebuild only when the route content actually changes: callers pass fresh
  // array identities on every render (and GPS ticks re-render often), and a
  // map rebuild per render would re-request tiles until the tile server
  // rate-limits us into a gray map.
  const stopsKey = JSON.stringify(stops);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      const L = await import("leaflet");
      if (cancelled || !containerRef.current) return;
      const built = buildMap(L, containerRef.current, JSON.parse(stopsKey) as MapStop[], zoom, currentPositionRef.current);
      if (!built) return;
      mapRef.current = built.map;
      markersRef.current = built.markers;
      leafletRef.current = L;
      prevCurrentRef.current = currentPositionRef.current;
    })();

    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
      markersRef.current = new Map();
    };
  }, [stopsKey, zoom]);

  useEffect(() => {
    const L = leafletRef.current;
    const map = mapRef.current;
    if (!L || !map || markersRef.current.size === 0) return;
    markersRef.current.forEach((marker, position) => {
      marker.setIcon(numberIcon(L, position, position === currentPosition));
    });
    if (currentPosition !== undefined && prevCurrentRef.current !== undefined && prevCurrentRef.current !== currentPosition) {
      const marker = markersRef.current.get(currentPosition);
      if (marker) map.panTo(marker.getLatLng(), { animate: true });
    }
    prevCurrentRef.current = currentPosition;
  }, [currentPosition]);

  return (
    <div
      ref={containerRef}
      className="route-map rounded-sm border border-line"
      style={fill ? { position: "absolute", inset: 0 } : { height }}
      role="img"
      aria-label="Mapa del recorrido con marcadores numerados; debajo tenés la lista de paradas."
    />
  );
}

type LeafletModule = typeof import("leaflet");

function buildMap(
  L: LeafletModule,
  container: HTMLDivElement | null,
  stops: MapStop[],
  zoom: number,
  currentPosition: number | undefined,
): { map: LeafletMap; markers: Map<number, Marker> } | null {
  if (!container || stops.length === 0) return null;

  // Race guard: a previous effect run may have created a map after its own
  // cleanup already ran (StrictMode remounts, fast dependency changes).
  // Leaflet keeps no public registry, so we track the instance ourselves.
  const previous = (container as HTMLDivElement & { __trazoMap?: LeafletMap }).__trazoMap;
  previous?.remove();

  // Zoom on the right: the walkthrough title card overlays the top-left.
  const map = L.map(container, { scrollWheelZoom: false, zoomControl: false }).setView(
    [stops[0].lat, stops[0].lng],
    zoom,
  );
  L.control.zoom({ position: "topright" }).addTo(map);
  addTiles(L, map);
  const layer = L.layerGroup().addTo(map);
  const markers = addMarkers(L, layer, stops, currentPosition);
  addPolyline(L, layer, stops);
  fitRoute(L, map, stops);
  (container as HTMLDivElement & { __trazoMap?: LeafletMap }).__trazoMap = map;
  return { map, markers };
}

function addTiles(L: LeafletModule, map: LeafletMap) {
  L.tileLayer(tileTemplate(), {
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a>',
    maxZoom: 19,
  }).addTo(map);
}

function tileTemplate(): string {
  const key = process.env.NEXT_PUBLIC_MAPTILER_KEY ?? "";
  if (key && !key.startsWith("LOCAL_PLACEHOLDER")) {
    return `https://api.maptiler.com/maps/basic-v2/{z}/{x}/{y}.png?key=${key}`;
  }
  // shortcut: no real MapTiler key locally, OSM tiles; switch on key setup
  return "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
}

function addMarkers(L: LeafletModule, layer: LayerGroup, stops: MapStop[], currentPosition: number | undefined) {
  const markers = new Map<number, Marker>();
  for (const stop of stops) {
    const marker = L.marker([stop.lat, stop.lng], {
      icon: numberIcon(L, stop.position, stop.position === currentPosition),
      zIndexOffset: stop.position === currentPosition ? 1000 : 0,
    })
      .addTo(layer)
      .bindTooltip(stop.name, { direction: "top", offset: [0, -8] });
    markers.set(stop.position, marker);
  }
  return markers;
}

function addPolyline(L: LeafletModule, layer: LayerGroup, stops: MapStop[]) {
  L.polyline(
    stops.map((s) => [s.lat, s.lng] as [number, number]),
    { color: ACCENT, weight: 2, dashArray: "6 6", opacity: 0.9 },
  ).addTo(layer);
}

function fitRoute(L: LeafletModule, map: LeafletMap, stops: MapStop[]) {
  if (stops.length === 1) {
    map.setView([stops[0].lat, stops[0].lng], map.getZoom() || 14);
    return;
  }
  map.fitBounds(L.latLngBounds(stops.map((s) => [s.lat, s.lng])).pad(0.15));
}

function numberIcon(L: LeafletModule, position: number, isCurrent: boolean) {
  const cls = isCurrent ? "route-map-marker is-current tnum" : "route-map-marker tnum";
  const size = isCurrent ? 38 : 26;
  const anchor = size / 2;
  const html = `<span class="${cls}">${position}</span>`;
  return L.divIcon({
    html,
    className: "route-map-marker-wrap",
    iconSize: [size, size],
    iconAnchor: [anchor, anchor],
  });
}

// Marker accent consistent with the design tokens.
const ACCENT = "#B4501E";
