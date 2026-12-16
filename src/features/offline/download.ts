"use client";

import { idb } from "./idb";

export interface DownloadableRoute {
  slug: string;
  title: string;
}

/**
 * Saves the route for offline (SPEC v2, offline light): the route content
 * (stops, notes, panel) is cached via the page cache on the next visit and
 * registered in IndexedDB. No tile precache (D-024): the map needs network,
 * everything else works without it.
 */
export async function downloadRoute(route: DownloadableRoute): Promise<void> {
  const page = await fetch(`/recorrer/${route.slug}`);
  if (!page.ok) {
    throw new Error("No se pudieron descargar los datos del recorrido.");
  }
  await idb.markSaved({ slug: route.slug, title: route.title, savedAt: Date.now() });
}
