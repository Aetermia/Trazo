import {
  OFFLINE_MAX_TILES_PER_ROUTE,
  OFFLINE_TILE_ZOOM_MAX,
  OFFLINE_TILE_ZOOM_MIN,
} from "@/shared/config";

export interface Bbox {
  south: number;
  west: number;
  north: number;
  east: number;
}

export function bboxFromPoints(points: { lat: number; lng: number }[]): Bbox {
  const lats = points.map((p) => p.lat);
  const lngs = points.map((p) => p.lng);
  return {
    south: Math.min(...lats),
    north: Math.max(...lats),
    west: Math.min(...lngs),
    east: Math.max(...lngs),
  };
}

/** Deduped tile URLs covering the bbox at zooms 13..17, capped per SPEC. */
export function tileUrlsFor(bbox: Bbox, baseTileUrl: string): string[] {
  const byZoom = allZooms(bbox, baseTileUrl);
  if (byZoom.length > OFFLINE_MAX_TILES_PER_ROUTE) {
    return byZoom.slice(0, OFFLINE_MAX_TILES_PER_ROUTE);
  }
  return byZoom;
}

function allZooms(bbox: Bbox, baseTileUrl: string): string[] {
  const urls: string[] = [];
  for (let zoom = OFFLINE_TILE_ZOOM_MIN; zoom <= OFFLINE_TILE_ZOOM_MAX; zoom++) {
    urls.push(...zoomUrls(bbox, zoom, baseTileUrl));
  }
  return [...new Set(urls)];
}

function zoomUrls(bbox: Bbox, zoom: number, baseTileUrl: string): string[] {
  const range = tilesIn(bbox, zoom);
  const urls: string[] = [];
  for (let x = range.x0; x <= range.x1; x++) {
    urls.push(...columnUrls(range, x, toPattern(baseTileUrl, zoom)));
  }
  return urls;
}

function toPattern(baseTileUrl: string, zoom: number) {
  return (x: number, y: number) => `${baseTileUrl}/${zoom}/${x}/${y}.png`;
}

function columnUrls(range: TileRange, x: number, pattern: (x: number, y: number) => string): string[] {
  const urls: string[] = [];
  for (let y = range.y0; y <= range.y1; y++) {
    urls.push(pattern(x, y));
  }
  return urls;
}


export interface TileRange {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

export function tilesIn(bbox: Bbox, zoom: number): TileRange {
  return {
    x0: lonToTile(bbox.west, zoom),
    x1: lonToTile(bbox.east, zoom),
    y0: latToTile(bbox.north, zoom),
    y1: latToTile(bbox.south, zoom),
  };
}

function lonToTile(lon: number, zoom: number): number {
  return Math.floor(((lon + 180) / 360) * 2 ** zoom);
}

function latToTile(lat: number, zoom: number): number {
  const rad = (lat * Math.PI) / 180;
  return Math.floor(((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2) * 2 ** zoom);
}
