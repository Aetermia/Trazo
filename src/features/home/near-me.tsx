"use client";

import { Button } from "@/shared/ui";
import { formatDistance, type NearPlace } from "./search";

/** "¿O querés que busquemos cerca tuyo?" + its result list. */
export function NearMeBlock({
  state,
  onFind,
}: {
  state: { near: NearPlace[] | null; geoError: string | null; locating: boolean };
  onFind: () => void;
}) {
  const { near, geoError, locating } = state;
  return (
    <div className="w-full text-left">
      <p className="text-sm text-ink-soft">¿O querés que busquemos cerca tuyo?</p>
      <Button variant="secondary" className="mt-2 w-full" onClick={onFind} disabled={locating}>
        {locating ? "Buscando…" : "Buscar cerca de mí"}
      </Button>
      {geoError ? (
        <p className="mt-2 text-sm text-red-800" role="alert">
          {geoError}
        </p>
      ) : null}
      {near ? <NearbyList places={near} /> : null}
    </div>
  );
}

const categoryLabels: Record<string, string> = {
  green: "espacio verde",
  food: "comida",
  culture: "cultura",
  sport: "deporte",
  viewpoint: "mirador",
  heritage: "patrimonio",
  other: "lugar",
};

function NearbyList({ places }: { places: NearPlace[] }) {
  return (
    <ul className="mt-4 flex flex-col gap-2">
      {places.map((place) => (
        <li
          key={place.id}
          className="flex items-center justify-between rounded-sm border border-line bg-paper-raised p-3"
        >
          <div>
            <p className="text-sm font-medium">{place.name}</p>
            <p className="text-xs text-ink-soft">{categoryLabels[place.categoryGroup] ?? "lugar"}</p>
          </div>
          <p className="tnum text-xs text-accent">{formatDistance(place.distanceMeters)}</p>
        </li>
      ))}
      {places.length === 0 ? (
        <li className="rounded-sm border border-line bg-paper-raised p-3 text-sm text-ink-soft">
          No encontramos lugares en un radio de 3 km.
        </li>
      ) : null}
    </ul>
  );
}
