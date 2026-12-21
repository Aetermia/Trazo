"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { saveDraftRoute } from "../actions";
import { Field } from "@/shared/ui";
import { toRouteInput, type EditorState } from "./editor-types";
import { ModeField } from "./mode-field";
import { CityField, type CityOption } from "./city-field";
import { EditorSummary } from "./editor-summary";
import { PlaceSearch } from "./place-search";
import { StopListEditor } from "./stop-list-editor";

type SetState = (fn: (prev: EditorState) => EditorState) => void;

/** Create and edit a route (SPEC phase 6). Saves as draft. */
export function RouteEditor({ initial, cities = [] }: { initial?: EditorState; cities?: CityOption[] }) {
  const blank: EditorState = { slug: "", citySlug: cities[0]?.slug, title: "", description: "", mode: "walk", stops: [] };
  return <EditorForm initial={initial ?? blank} cities={initial ? [] : cities} />;
}

function EditorForm({ initial, cities }: { initial: EditorState; cities: CityOption[] }) {
  const router = useRouter();
  const [state, setState] = useState(initial);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSave() {
    setPending(true);
    const result = await saveDraftRoute(toRouteInput(state));
    setPending(false);
    if (result.ok) router.push("/cuenta");
    else setMessage(saveErrorMessage(result.error));
  }

  const onPatch = (patch: Partial<EditorState>) => setState((prev) => ({ ...prev, ...patch }));
  return (
    <div className="flex flex-col gap-5">
      <CityField cities={cities} value={state.citySlug} onPatch={onPatch} />
      <RouteFields state={state} onPatch={onPatch} />
      <PlaceSection
        state={state}
        setState={setState}
        onDuplicate={() => setMessage("Ese lugar ya está en el recorrido.")}
      />
      <EditorSummary state={state} />
      {message ? <p role="status" className="text-sm text-accent">{message}</p> : null}
      <SaveButton pending={pending} onSave={() => void handleSave()} />
    </div>
  );
}

function PlaceSection({
  state,
  setState,
  onDuplicate,
}: {
  state: EditorState;
  setState: SetState;
  onDuplicate: () => void;
}) {
  return (
    <>
      <PlaceSearch onPick={pickPlace(state, setState, onDuplicate)} />
      <StopListEditor
        stops={state.stops}
        onMove={moveStop(state, setState)}
        onUpdate={patchStop(setState)}
        onRemove={removeStop(setState)}
      />
    </>
  );
}

function pickPlace(
  state: EditorState,
  setState: SetState,
  onDuplicate: () => void,
) {
  return (place: { id: string; name: string; lat: number; lng: number }) => {
    if (state.stops.some((stop) => stop.placeId === place.id)) {
      onDuplicate();
      return;
    }
    setState((prev) => ({
      ...prev,
      stops: [
        ...prev.stops,
        { placeId: place.id, placeName: place.name, stayMinutes: 30, note: "", legMode: "walk", lat: place.lat, lng: place.lng },
      ],
    }));
  };
}

function moveStop(state: EditorState, setState: SetState) {
  return (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= state.stops.length) return;
    setState((prev) => {
      const stops = [...prev.stops];
      [stops[index], stops[target]] = [stops[target], stops[index]];
      return { ...prev, stops };
    });
  };
}

function patchStop(setState: SetState) {
  return (index: number, patch: Partial<EditorState["stops"][number]>) =>
    setState((prev) => ({
      ...prev,
      stops: prev.stops.map((stop, i) => (i === index ? { ...stop, ...patch } : stop)),
    }));
}

function removeStop(setState: SetState) {
  return (index: number) =>
    setState((prev) => ({ ...prev, stops: prev.stops.filter((_, i) => i !== index) }));
}

const SAVE_ERRORS: Record<string, string> = {
  slug_taken: "Ya existe un recorrido con ese nombre. Probá con otro título.",
  invalid: "Revisá el título (5 a 80 letras) y los tiempos (5 a 480 minutos por parada).",
  published_invalid: "Este recorrido está publicado: necesita título de 5+ letras y al menos 3 paradas.",
  unauthorized: "Tu sesión venció: ingresá de nuevo para guardar.",
  forbidden: "Solo las cuentas creadoras pueden guardar recorridos.",
};

function saveErrorMessage(error: string): string {
  return SAVE_ERRORS[error] ?? "No se pudo guardar. Probá de nuevo.";
}

function RouteFields({ state, onPatch }: { state: EditorState; onPatch: (patch: Partial<EditorState>) => void }) {
  return (
    <section className="flex flex-col gap-3">
      <TitleField value={state.title} onPatch={onPatch} />
      <DescriptionField value={state.description} onPatch={onPatch} />
      <ModeField value={state.mode} onPatch={onPatch} />
    </section>
  );
}

function TitleField({ value, onPatch }: { value: string; onPatch: (patch: Partial<EditorState>) => void }) {
  const label = "Título";
  return (
    <Field label={label} hint="Entre 5 y 80 letras.">
      {(id) => (
        <input
          id={id}
          value={value}
          onChange={(event) => onPatch({ title: event.target.value })}
          minLength={5}
          maxLength={80}
          className="min-h-11 rounded-sm border border-line-strong bg-paper-raised px-3 text-[15px] focus:outline-accent"
        />
      )}
    </Field>
  );
}

function DescriptionField({ value, onPatch }: { value: string; onPatch: (patch: Partial<EditorState>) => void }) {
  return (
    <Field label="Descripción" hint="Hasta 1500 caracteres, opcional.">
      {(id) => (
        <textarea
          id={id}
          value={value}
          onChange={(event) => onPatch({ description: event.target.value })}
          rows={3}
          maxLength={1500}
          className="rounded-sm border border-line-strong bg-paper-raised px-3 py-2 text-[15px] focus:outline-accent"
        />
      )}
    </Field>
  );
}

function SaveButton({ pending, onSave }: { pending: boolean; onSave: () => void }) {
  return (
    <button
      type="button"
      onClick={onSave}
      disabled={pending}
      className="flex min-h-12 items-center justify-center rounded-full bg-accent px-6 font-medium text-accent-ink shadow-soft hover:brightness-110 disabled:opacity-60"
    >
      {pending ? "Guardando…" : "Guardar borrador"}
    </button>
  );
}
