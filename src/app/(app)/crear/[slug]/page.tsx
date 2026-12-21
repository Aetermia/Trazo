import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { RouteEditor, loadOwnDraft } from "@/features/routes";

// Reads the session or per-request data: blocking render (Next 16 cacheComponents).
export const instant = false;

export const metadata: Metadata = {
  title: "Editar recorrido · Trazo",
};

/** Route editing (SPEC phase 6): own drafts only, RLS enforced. */
export default async function EditarPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const draft = await loadOwnDraft(slug);
  if (!draft) notFound();
  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-6 px-5 pb-16 pt-8">
      <header>
        <h1 className="font-display text-3xl font-semibold">Editar recorrido</h1>
        <p className="mt-1 text-sm text-ink-soft">
          Cambiá paradas, tiempos y notas. Después publicá desde “Tu cuenta”.
        </p>
      </header>
      <RouteEditor initial={toEditorState(draft)} />
    </main>
  );
}

function toEditorState(draft: NonNullable<Awaited<ReturnType<typeof loadOwnDraft>>>) {
  return {
    slug: draft.slug,
    title: draft.title,
    description: draft.description ?? "",
    mode: draft.mode,
    stops: draft.stops.map((stop) => ({
      placeId: stop.placeId,
      placeName: stop.placeName,
      stayMinutes: stop.stayMinutes,
      note: stop.note ?? "",
      legMode: stop.legMode,
      reportsCount: stop.reportsCount,
      lat: stop.lat,
      lng: stop.lng,
    })),
  };
}
