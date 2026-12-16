"use client";

import Link from "next/link";
import { formatDistance, type NearRoute } from "./search";

/**
 * "¿O querés que busquemos cerca tuyo?" works as a hyperlink (user request:
 * no button). Clicking asks for the location and lists nearby routes.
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
    <div className="w-full text-left">
      <button
        type="button"
        onClick={onFind}
        disabled={locating}
        className="text-left text-sm text-accent underline underline-offset-2 disabled:opacity-60"
      >
        {locating ? "Buscando recorridos cerca tuyo…" : "¿O querés que busquemos cerca tuyo?"}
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
    <ul className="mt-3 flex flex-col gap-2">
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
