"use client";

import Link from "next/link";
import { formatDistance, formatMinutes } from "@/shared/lib/geo";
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
        className="min-h-13 w-full rounded-full bg-accent px-6 text-[16px] font-semibold text-accent-ink shadow-lift transition hover:brightness-110 disabled:opacity-60"
      >
        {locating ? "Buscando cerca tuyo…" : "Ver qué hay cerca mío"}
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
    <ul className="mt-4 flex flex-col gap-2.5 text-left">
      {routes.map((route) => (
        <li key={route.slug}>
          <Link
            href={`/${route.citySlug}/${route.slug}`}
            className="flex items-center justify-between gap-3 rounded-sm bg-paper-raised p-4 shadow-soft transition hover:-translate-y-0.5 hover:shadow-lift"
          >
            <div>
              <p className="font-medium">{route.title}</p>
              <p className="tnum text-sm text-ink-soft">
                {route.stopsCount} paradas · ≈ {formatMinutes(route.totalMinutes)}
              </p>
            </div>
            <p className="tnum shrink-0 rounded-full bg-accent-soft px-3 py-1 text-xs font-medium text-accent">
              a {formatDistance(route.distanceMeters)}
            </p>
          </Link>
        </li>
      ))}
      {routes.length === 0 ? (
        <li className="rounded-sm bg-paper-raised p-4 text-sm text-ink-soft shadow-soft">
          Todavía no hay recorridos cerca tuyo. Mirá los de las ciudades de abajo.
        </li>
      ) : null}
    </ul>
  );
}
