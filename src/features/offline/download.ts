"use client";

import { bboxFromPoints, tileUrlsFor, type Bbox } from "./tile-precache";
import { idb } from "./idb";

export interface DownloadableRoute {
  slug: string;
  title: string;
  points: { lat: number; lng: number }[];
  tileBaseUrl: string;
}

/**
 * Saves the route for offline (SPEC section 8): registers it in IndexedDB
 * and precaches the map tiles covering the route area through the service
 * worker (cache-first on tile hosts). Also warms the recorrer page.
 */
export async function downloadRoute(route: DownloadableRoute): Promise<number> {
  const bbox = bboxFromRoute(route.points);
  const tiles = tileUrlsFor(bbox, route.tileBaseUrl);

  const statuses = await Promise.allSettled(tiles.map((url) => fetch(url)));
  const failed = statuses.filter((status) => status.status === "rejected").length;

  const page = await fetch(`/recorrer/${route.slug}`);
  if (!page.ok && failed === tiles.length) {
    throw new Error("No se pudieron descargar los datos del recorrido.");
  }

  await idb.markSaved({ slug: route.slug, title: route.title, savedAt: Date.now() });
  return tiles.length - failed;
}

function bboxFromRoute(points: { lat: number; lng: number }[]): Bbox {
  if (points.length === 0) {
    throw new Error("El recorrido no tiene paradas.");
  }
  return bboxFromPoints(points);
}
