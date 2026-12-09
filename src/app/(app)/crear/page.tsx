import type { Metadata } from "next";
import { RouteEditor } from "@/features/routes";

export const metadata: Metadata = {
  title: "Nuevo recorrido · Trazo",
};

/** Route creation (SPEC phase 6). */
export default function CrearPage() {
  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-6 px-4 pb-16 pt-6">
      <header>
        <h1 className="font-display text-2xl font-semibold">Nuevo recorrido</h1>
        <p className="mt-1 text-sm text-ink-soft">
          Elegí lugares de la ciudad, ordená las paradas y guardá tu borrador.
        </p>
      </header>
      <RouteEditor />
    </main>
  );
}
