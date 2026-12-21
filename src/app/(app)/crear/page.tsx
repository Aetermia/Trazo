import type { Metadata } from "next";
import Link from "next/link";
import { RouteEditor, listCities } from "@/features/routes";
import { authGuard } from "@/shared/lib";

// Reads the session: blocking render (Next 16 cacheComponents).
export const instant = false;

export const metadata: Metadata = {
  title: "Nuevo recorrido · Trazo",
};

/** Route creation (SPEC phase 6): creators and admins only in the MVP. */
export default async function CrearPage() {
  const [session, cities] = await Promise.all([authGuard(), listCities()]);
  if (session.role === "user") return <CreatorsOnly />;
  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-6 px-5 pb-16 pt-8">
      <header>
        <h1 className="font-display text-3xl font-semibold">Nuevo recorrido</h1>
        <p className="mt-1 text-[15px] text-ink-soft">
          Elegí lugares de la ciudad, ordená las paradas y guardá tu borrador.
        </p>
      </header>
      <RouteEditor cities={cities.map((city) => ({ slug: city.slug, name: city.name }))} />
    </main>
  );
}

function CreatorsOnly() {
  return (
    <main className="mx-auto flex max-w-md flex-col gap-4 px-5 pb-16 pt-10">
      <h1 className="font-display text-3xl font-semibold">Crear recorridos</h1>
      <div className="rounded-sm border border-line bg-paper-raised p-5 shadow-soft">
        <p className="text-[15px]">
          Por ahora los recorridos los arma el equipo de Trazo junto a creadores invitados.
        </p>
        <p className="mt-2 text-sm text-ink-soft">
          ¿Conocés tu ciudad como nadie y querés sumar uno? Escribinos y te damos acceso.
        </p>
        <Link href="/" className="mt-4 inline-flex min-h-11 items-center rounded-full bg-accent px-5 text-sm font-medium text-accent-ink">
          Volver al inicio
        </Link>
      </div>
    </main>
  );
}
