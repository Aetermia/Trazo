import type { LayerGroup, Map as LeafletMap, Marker } from "leaflet";
import type { MapStop } from "./route-map";

export type LeafletModule = typeof import("leaflet");

export interface BuildMapInput {
  container: HTMLDivElement | null;
  stops: MapStop[];
  zoom: number;
  currentPosition: number | undefined;
}

export function buildMap(
  L: LeafletModule,
  input: BuildMapInput,
): { map: LeafletMap; markers: Map<number, Marker> } | null {
  const { container, stops, zoom, currentPosition } = input;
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
  const markers = addMarkers(L, layer, { stops, currentPosition });
  addPolyline(L, layer, stops);
  fitRoute(L, map, stops);
  (container as HTMLDivElement & { __trazoMap?: LeafletMap }).__trazoMap = map;
  return { map, markers };
}

const OSM_ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';
const MAPTILER_ATTRIBUTION = '&copy; <a href="https://www.maptiler.com/copyright/">MapTiler</a> ' + OSM_ATTRIBUTION;

/** Visible attribution on every map: OSM license and MapTiler terms (PDF risks table). */
function addTiles(L: LeafletModule, map: LeafletMap) {
  const template = tileTemplate();
  L.tileLayer(template, {
    attribution: template.includes("maptiler") ? MAPTILER_ATTRIBUTION : OSM_ATTRIBUTION,
    maxZoom: 19,
  }).addTo(map);
}

function tileTemplate(): string {
  const key = process.env.NEXT_PUBLIC_MAPTILER_KEY ?? "";
  if (key && !key.startsWith("LOCAL_PLACEHOLDER") && key !== "placeholder") {
    return `https://api.maptiler.com/maps/basic-v2/{z}/{x}/{y}.png?key=${key}`;
  }
  // shortcut: no real MapTiler key locally, OSM tiles; switch on key setup
  return "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
}

function addMarkers(L: LeafletModule, layer: LayerGroup, input: { stops: MapStop[]; currentPosition: number | undefined }) {
  const markers = new Map<number, Marker>();
  for (const stop of input.stops) {
    const isCurrent = stop.position === input.currentPosition;
    const marker = L.marker([stop.lat, stop.lng], {
      icon: numberIcon(L, stop.position, isCurrent),
      zIndexOffset: isCurrent ? 1000 : 0,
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

export function numberIcon(L: LeafletModule, position: number, isCurrent: boolean) {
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
