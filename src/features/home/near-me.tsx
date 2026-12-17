"use client";

import Link from "next/link";
import { formatDistance } from "@/shared/lib/geo";
import type { NearRoute } from "./search";

/**
 * Primary home action: find routes near the user. The big button asks for
 * the location and lists nearby walks (the app's concept: routes, not
 * businesses).
 */
export function NearMeBlock({
  state,
  onFind,
}: {
  state: { routes: NearRoute[] | null; geoError: string | null; locating: boolean };
  onFind: () => void;
}) {
  const { routes, geoError, locating } = state;
  return (
    <div className="w-full text-center">
      <button
        type="button"
        onClick={onFind}
        disabled={locating}
        className="min-h-12 w-full rounded-sm bg-accent px-6 text-[16px] font-medium text-paper shadow-[0_4px_12px_rgba(180,80,30,0.35)] hover:brightness-110 disabled:opacity-60"
      >
        {locating ? "Buscando recorridos cerca tuyo…" : "Ver qué hay cerca mío"}
      </button>
      {geoError ? (
        <p className="mt-2 text-sm text-red-800" role="alert">
          {geoError}
        </p>
      ) : null}
      {routes ? <RouteList routes={routes} /> : null}
    </div>
  );
}

function RouteList({ routes }: { routes: NearRoute[] }) {
  return (
    <ul className="mt-3 flex flex-col gap-2 text-left">
      {routes.map((route) => (
        <li key={route.slug}>
          <Link
            href={`/tandil/${route.slug}`}
            className="flex items-center justify-between rounded-sm border border-line bg-paper-raised p-3 hover:border-accent"
          >
            <div>
              <p className="text-sm font-medium">{route.title}</p>
              <p className="text-xs text-ink-soft">
                {route.stopsCount} paradas · ≈ {route.totalMinutes} min
              </p>
            </div>
            <p className="tnum text-xs text-accent">{formatDistance(route.distanceMeters)}</p>
          </Link>
        </li>
      ))}
      {routes.length === 0 ? (
        <li className="rounded-sm border border-line bg-paper-raised p-3 text-sm text-ink-soft">
          No hay recorridos publicados cerca tuyo todavía.
        </li>
      ) : null}
    </ul>
  );
}
