"use client";

import Link from "next/link";
import { useState } from "react";
import { currentPosition, nearbyRoutes, type CityHit, type NearRoute } from "./search";
import { NearMeBlock } from "./near-me";
import { PlaceSearch } from "./place-search";

/**
 * Home actions: near-me first, then the cities we cover, then search. The
 * location is asked only when the visitor taps "cerca mío", never on load.
 */
export function HomeHero({ cities }: { cities: CityHit[] }) {
  const [near, setNear] = useState<NearRoute[] | null>(null);
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);

  const onFind = (): void => {
    void findNearby({ setNear, setGeoError, setLocating });
  };

  return (
    <div className="flex w-full flex-col items-center gap-5 text-center">
      <NearMeBlock state={{ routes: near, geoError, locating }} onFind={onFind} />
      <CityLinks cities={cities} />
      <button type="button" onClick={() => setSearchOpen(!searchOpen)} className="text-sm text-ink-soft underline decoration-line-strong underline-offset-4 hover:text-accent" aria-expanded={searchOpen}>
        ¿Buscás otra ciudad?
      </button>
      {searchOpen ? <PlaceSearch /> : null}
    </div>
  );
}

function CityLinks({ cities }: { cities: CityHit[] }) {
  if (cities.length === 0) return null;
  return (
    <div className="flex w-full flex-col gap-2">
      {cities.map((city) => (
        <Link
          key={city.slug}
          href={`/${city.slug}`}
          className="flex min-h-13 w-full items-center justify-center rounded-full border border-line-strong bg-paper-raised px-6 text-[16px] font-medium shadow-soft hover:border-accent hover:text-accent"
        >
          Explorar recorridos en {city.name}
        </Link>
      ))}
    </div>
  );
}

async function findNearby(report: {
  setNear: (value: NearRoute[] | null) => void;
  setGeoError: (value: string | null) => void;
  setLocating: (value: boolean) => void;
}): Promise<void> {
  report.setGeoError(null);
  report.setLocating(true);
  try {
    const position = await currentPosition();
    report.setNear(await nearbyRoutes(position.coords.latitude, position.coords.longitude));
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
