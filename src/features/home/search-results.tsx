"use client";

import Link from "next/link";
import type { CityHit, RouteHit } from "./search";

/** Result list under the search box: cities first, then routes. */
export function SearchResults({ cities, routes }: { cities: CityHit[]; routes: RouteHit[] }) {
  if (cities.length + routes.length === 0) return null;
  return (
    <ul className="mt-3 flex flex-col gap-2 text-left">
      {cities.map((city) => (
        <li key={city.slug}>
          <Link
            href={`/${city.slug}`}
            className="block rounded-sm border border-line bg-paper-raised p-3 hover:border-accent"
          >
            <p className="text-sm font-medium">{city.name}</p>
            <p className="text-xs text-ink-soft">Ciudad · ver recorridos</p>
          </Link>
        </li>
      ))}
      {routes.map((route) => (
        <li key={route.slug}>
          <Link
            href={`/tandil/${route.slug}`}
            className="block rounded-sm border border-line bg-paper-raised p-3 hover:border-accent"
          >
            <p className="text-sm font-medium">{route.title}</p>
            <p className="text-xs text-ink-soft">Recorrido</p>
          </Link>
        </li>
      ))}
    </ul>
  );
}
