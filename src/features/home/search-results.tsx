"use client";

import Link from "next/link";
import type { CityHit, PlaceHit, RouteHit } from "./search";

/** Result list under the search box: our cities, geocoder city suggestions, routes. */
export function SearchResults({
  cities,
  places,
  routes,
  onSelectPlace,
}: {
  cities: CityHit[];
  places: PlaceHit[];
  routes: RouteHit[];
  onSelectPlace: (place: PlaceHit) => void;
}) {
  if (cities.length + places.length + routes.length === 0) return null;
  return (
    <ul className="mt-3 flex flex-col gap-2 text-left">
      {cities.map((city) => (
        <CityRow key={city.slug} city={city} />
      ))}
      {places.map((place) => (
        <PlaceRow key={place.id} place={place} onSelect={onSelectPlace} />
      ))}
      {routes.map((route) => (
        <RouteRow key={route.slug} route={route} />
      ))}
    </ul>
  );
}

const rowClass = "block w-full rounded-sm bg-paper-raised p-4 text-left shadow-soft hover:text-accent";

function CityRow({ city }: { city: CityHit }) {
  return (
    <li>
      <Link href={`/${city.slug}`} className={rowClass}>
        <p className="text-sm font-medium">{city.name}</p>
        <p className="text-xs text-ink-soft">Ciudad · ver recorridos</p>
      </Link>
    </li>
  );
}

function PlaceRow({ place, onSelect }: { place: PlaceHit; onSelect: (place: PlaceHit) => void }) {
  return (
    <li>
      <button type="button" onClick={() => onSelect(place)} className={rowClass}>
        <p className="text-sm font-medium">{place.label}</p>
        <p className="text-xs text-ink-soft">Ciudad · todavía sin recorridos</p>
      </button>
    </li>
  );
}

function RouteRow({ route }: { route: RouteHit }) {
  return (
    <li>
      <Link href={`/${route.citySlug}/${route.slug}`} className={rowClass}>
        <p className="text-sm font-medium">{route.title}</p>
        <p className="text-xs text-ink-soft">Recorrido</p>
      </Link>
    </li>
  );
}
