"use client";

import { useState } from "react";
import { searchPlaces, type PlaceOption } from "@/features/places";
import { Field } from "@/shared/ui";

/** Search places by name and pick one to add as a stop. */
export function PlaceSearch({ onPick }: { onPick: (place: PlaceOption) => void }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<PlaceOption[]>([]);
  const [searching, setSearching] = useState(false);
  const [searched, setSearched] = useState(false);

  async function run() {
    setSearching(true);
    setResults(await searchPlaces(query));
    setSearching(false);
    setSearched(true);
  }

  return (
    <section>
      <Field label="Buscar lugar" hint="Lugares de la ciudad cargados desde OpenStreetMap.">
        {(id) => (
          <div className="flex gap-2">
            <SearchInput id={id} value={query} setValue={setQuery} onRun={() => void run()} />
            <SearchButton onSearch={() => void run()} searching={searching} />
          </div>
        )}
      </Field>
      <SearchOutcome searched={searched} searching={searching} results={results} onPick={onPick} onClear={() => setResults([])} />
    </section>
  );
}

interface SearchOutcomeProps {
  searched: boolean;
  searching: boolean;
  results: PlaceOption[];
  onPick: (place: PlaceOption) => void;
  onClear: () => void;
}

function SearchOutcome({ searched, searching, results, onPick, onClear }: SearchOutcomeProps) {
  if (results.length === 0 && searched && !searching) return <NoResults />;
  return <SearchResults results={results} onPick={onPick} onClear={onClear} />;
}

function NoResults() {
  return (
    <p role="status" className="mt-2 rounded-sm border border-line bg-paper-raised p-3 text-sm text-ink-soft">
      No encontramos lugares con ese nombre. Probá otra palabra.
    </p>
  );
}

interface SearchInputProps {
  id: string;
  value: string;
  setValue: (v: string) => void;
  onRun: () => void;
}

function SearchInput({ id, value, setValue, onRun }: SearchInputProps) {
  return (
    <input
      id={id}
      value={value}
      onChange={(event) => setValue(event.target.value)}
      onKeyDown={(event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          onRun();
        }
      }}
      className="min-h-11 flex-1 rounded-sm border border-line-strong bg-paper-raised px-3 text-[15px] focus:outline-accent"
    />
  );
}

function SearchButton({ onSearch, searching }: { onSearch: () => void; searching: boolean }) {
  return (
    <button
      type="button"
      onClick={onSearch}
      disabled={searching}
      className="min-h-11 rounded-sm border border-line-strong px-4 text-sm font-medium hover:bg-accent/5 disabled:opacity-50"
    >
      {searching ? "…" : "Buscar"}
    </button>
  );
}

function SearchResults({
  results,
  onPick,
  onClear,
}: {
  results: PlaceOption[];
  onPick: (place: PlaceOption) => void;
  onClear: () => void;
}) {
  if (results.length === 0) return null;
  return (
    <ul className="mt-2 flex flex-col divide-y divide-line rounded-sm border border-line">
      {results.map((place) => (
        <li key={place.id}>
          <button
            type="button"
            onClick={() => {
              onPick(place);
              onClear();
            }}
            className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm hover:bg-paper-sunken"
          >
            <span>{place.name}</span>
            <span className="text-xs text-ink-faint">{place.categoryGroup}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
