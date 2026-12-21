"use client";

import { Field } from "@/shared/ui";
import type { EditorState } from "./editor-types";

export interface CityOption {
  slug: string;
  name: string;
}

/** City of a new route; hidden while there is a single city to choose. */
export function CityField({
  cities,
  value,
  onPatch,
}: {
  cities: CityOption[];
  value: string | undefined;
  onPatch: (patch: Partial<EditorState>) => void;
}) {
  if (cities.length < 2) return null;
  return (
    <Field label="Ciudad">
      {(id) => (
        <select
          id={id}
          value={value}
          onChange={(event) => onPatch({ citySlug: event.target.value })}
          className="min-h-11 rounded-sm border border-line-strong bg-paper-raised px-3 text-[15px] focus:outline-accent"
        >
          {cities.map((city) => (
            <option key={city.slug} value={city.slug}>
              {city.name}
            </option>
          ))}
        </select>
      )}
    </Field>
  );
}
