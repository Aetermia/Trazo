"use client";

import { useState } from "react";
import {
  currentPosition,
  nearbyPlaces,
  useRouteSearch,
  type CityHit,
  type NearPlace,
  type RouteHit,
} from "./search";
import { SearchResults } from "./search-results";
import { NearMeBlock } from "./near-me";

/**
 * Home search (S2 entry): find cities and routes by name, or use the device
 * location to list nearby places.
 */
export function HomeHero() {
  const [term, setTerm] = useState("");
  const [cities, setCities] = useState<CityHit[]>([]);
  const [routes, setRoutes] = useState<RouteHit[]>([]);
  const [near, setNear] = useState<NearPlace[] | null>(null);
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);

  useRouteSearch(term, setCities, setRoutes);

  return (
    <div className="flex flex-col items-center gap-8 text-center">
      <SearchBox term={term} setTerm={setTerm} cities={cities} routes={routes} />
      <NearMeBlock
        state={{ near, geoError, locating }}
        onFind={() => void findNearby({ setNear, setGeoError, setLocating })}
      />
    </div>
  );
}

async function findNearby(report: {
  setNear: (value: NearPlace[] | null) => void;
  setGeoError: (value: string | null) => void;
  setLocating: (value: boolean) => void;
}): Promise<void> {
  report.setGeoError(null);
  report.setLocating(true);
  try {
    const position = await currentPosition();
    report.setNear(await nearbyPlaces(position.coords.latitude, position.coords.longitude));
  } catch (error) {
    report.setGeoError(
      error instanceof Error && error.message === "denied"
        ? "Necesitamos permiso de ubicación para buscar cerca tuyo."
        : "No pudimos obtener tu ubicación. Probá de nuevo.",
    );
  } finally {
    report.setLocating(false);
  }
}

function SearchBox({
  term,
  setTerm,
  cities,
  routes,
}: {
  term: string;
  setTerm: (value: string) => void;
  cities: CityHit[];
  routes: RouteHit[];
}) {
  return (
    <div className="w-full">
      <input
        type="search"
        value={term}
        onChange={(event) => setTerm(event.target.value)}
        placeholder="¿Dónde querés buscar?"
        aria-label="Buscar ciudades y recorridos"
        className="min-h-12 w-full rounded-full border border-line-strong bg-paper-raised px-5 text-[16px] shadow-[0_2px_8px_rgba(28,27,24,0.08)] focus:outline-accent"
      />
      <SearchResults cities={cities} routes={routes} />
    </div>
  );
}
