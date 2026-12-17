"use client";

import { useEffect, useRef } from "react";
import type { Map as LeafletMap, LayerGroup } from "leaflet";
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
}

/**
 * Full map with numbered divIcon markers on a low-saturation base
 * (SPEC section 7). Client-side only (SPEC 15). Tiles come from MapTiler
 * when a real key exists, OSM tiles otherwise (placeholder, see DECISIONS).
 */
export function RouteMap({ stops, height = 380, fill = false, zoom = 14 }: RouteMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  // Rebuild only when the route content actually changes: callers pass fresh
  // array identities on every render (and GPS ticks re-render often), and a
  // map rebuild per render would re-request tiles until the tile server
  // rate-limits us into a gray map.
  const stopsKey = JSON.stringify(stops);

  useEffect(() => {
    let map: LeafletMap | null = null;

    (async () => {
      map = await buildMap(containerRef.current, JSON.parse(stopsKey) as MapStop[], zoom);
    })();

    return () => {
      map?.remove();
    };
  }, [stopsKey, zoom]);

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

async function buildMap(
  container: HTMLDivElement | null,
  stops: MapStop[],
  zoom: number,
): Promise<LeafletMap | null> {
  if (!container || stops.length === 0) return null;

  const L = await import("leaflet");
  // Zoom on the right: the walkthrough title card overlays the top-left.
  const map = L.map(container, { scrollWheelZoom: false, zoomControl: false }).setView(
    [stops[0].lat, stops[0].lng],
    zoom,
  );
  L.control.zoom({ position: "topright" }).addTo(map);
  addTiles(L, map);
  const layer = L.layerGroup().addTo(map);
  addMarkers(L, layer, stops);
  addPolyline(L, layer, stops);
  fitRoute(L, map, stops);
  return map;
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

function addMarkers(L: LeafletModule, layer: LayerGroup, stops: MapStop[]) {
  for (const stop of stops) {
    L.marker([stop.lat, stop.lng], { icon: numberIcon(L, stop.position) })
      .addTo(layer)
      .bindTooltip(stop.name, { direction: "top", offset: [0, -8] });
  }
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

function numberIcon(L: LeafletModule, position: number) {
  const html = `<span class="route-map-marker tnum">${position}</span>`;
  return L.divIcon({
    html,
    className: "route-map-marker-wrap",
    iconSize: [26, 26],
    iconAnchor: [13, 13],
  });
}

// Marker accent consistent with the design tokens.
const ACCENT = "#B4501E";
