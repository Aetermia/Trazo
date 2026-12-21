"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { coveredCity, useRouteSearch, type PlaceHit, type SearchResults as SearchHits } from "./search";
import { SearchResults } from "./search-results";

/** Text search with our results plus geocoder suggestions and the empty state. */
export function PlaceSearch() {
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
    <div className="w-full">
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
      placeholder="Escribí una ciudad o un recorrido"
      aria-label="Buscar ciudades y recorridos"
      className="min-h-12 w-full rounded-full border border-line-strong bg-paper-raised px-5 text-[16px] shadow-soft focus:outline-accent"
    />
  );
}

/** Empty state for a city we don't cover yet (creation is invite-only in the MVP). */
function NoRoutesYet({ place }: { place: PlaceHit }) {
  return (
    <div className="mt-3 w-full rounded-sm border border-line bg-paper-raised p-5 text-left shadow-soft">
      <p className="text-[15px]">
        Todavía no hay recorridos en <span className="font-medium">{place.name}</span>.
      </p>
      <p className="mt-1 text-sm text-ink-soft">
        Estamos empezando por Tandil. ¿Conocés {place.name} como nadie? Escribinos y armamos el primero juntos.
      </p>
    </div>
  );
}
