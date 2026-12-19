"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { currentPosition, nearbyRoutes, coveredCity, useRouteSearch, type NearRoute, type PlaceHit, type SearchResults as SearchHits } from "./search";
import { SearchResults } from "./search-results";
import { NearMeBlock } from "./near-me";

/** Home search (S2 entry): near-me first, "search elsewhere" secondary. */
export function HomeHero() {
  const [near, setNear] = useState<NearRoute[] | null>(null);
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [city, setCity] = useState("");

  useEffect(() => {
    async function init() {
      try {
        const pos = await currentPosition();
        const resp = await fetch(`/api/geocode?lat=${pos.coords.latitude}&lng=${pos.coords.longitude}&limit=1`);
        if (resp.ok) {
          const data = await resp.json();
          if (data?.results?.[0]?.label) setCity(data.results[0].label);
        }
      } catch (e) {
      void e;
        // keep empty city fallback
      }
    }
    init();
  }, []);

  const onFind = (): void => {
    void findNearby({ setNear, setGeoError, setLocating });
  };

  return (
    <div className="flex w-full flex-col items-center gap-6 text-center">
      <div className="text-lg font-medium text-ink">{city || "Ahora estas en tu ubicación"}</div>
      <NearMeBlock state={{ routes: near, geoError, locating }} onFind={onFind} />
      <button type="button" onClick={() => setSearchOpen(!searchOpen)} className="text-sm text-accent underline underline-offset-2" aria-expanded={searchOpen}>
        ¿Querés buscar en otro lado?
      </button>
      {searchOpen ? <PlaceSearch /> : null}
    </div>
  );
}

/** Text search with our results plus geocoder suggestions and the empty state. */
function PlaceSearch() {
  const router = useRouter();
  const [term, setTerm] = useState("");
  const [results, setResults] = useState<SearchHits>({ cities: [], routes: [], places: [] });
  const [pending, setPending] = useState<PlaceHit | null>(null);

  useRouteSearch(term, setResults);

  const selectPlace = (place: PlaceHit): void => {
    const covered = coveredCity([place], results.cities);
    if (covered) return router.push(`/${covered.slug}`);
    setPending(place);
    setTerm("");
  };

  return (
    <div className="mt-3 w-full">
      <SearchInput term={term} setTerm={setTerm} />
      <SearchResults cities={results.cities} places={results.places} routes={results.routes} onSelectPlace={selectPlace} />
      {pending ? <NoRoutesYet place={pending} /> : null}
    </div>
  );
}

function SearchInput({ term, setTerm }: { term: string; setTerm: (value: string) => void }) {
  return (
    <input
      type="search"
      autoFocus
      value={term}
      onChange={(event) => setTerm(event.target.value)}
      placeholder="¿En qué ciudad estás?"
      aria-label="Buscar ciudades y recorridos"
      className="min-h-12 w-full rounded-sm border border-line-strong bg-paper-raised px-5 text-[16px] shadow-[0_2px_8px_rgba(28,27,24,0.08)] focus:outline-accent"
    />
  );
}

/** Empty state for a city we don't cover yet: invite the visitor to create the first route. */
function NoRoutesYet({ place }: { place: PlaceHit }) {
  return (
    <div className="mt-3 w-full rounded-sm border border-line bg-paper-raised p-4 text-left">
      <p className="text-sm">
        Todavía no hay recorridos en <span className="font-medium">{place.name}</span>.
      </p>
      <p className="mt-1 text-xs text-ink-soft">Podés ser quien estrene Trazo ahí.</p>
      <Link href="/crear" className="mt-3 inline-block rounded-sm bg-accent px-4 py-2 text-sm text-paper">
        Armá el primero
      </Link>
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
