import { listPublishedRoutes, RouteList } from "@/features/routes";

// Public pages are fully data-driven: allow blocking render (Next 16 cacheComponents).
export const instant = false;

export default async function LandingPage() {
  // Landing = real listing for Tandil (SPEC section 7). No marketing sections.
  const result = await listPublishedRoutes("tandil", { sort: "best_rated" });
  const routes = result.ok ? result.routes : [];

  return (
    <main className="mx-auto w-full max-w-md px-4 py-6">
      <header className="mb-5">
        <p className="text-sm text-ink-soft">Tandil</p>
        <h1 className="font-display text-3xl font-semibold">Recorridos para conocer a pie</h1>
      </header>
      <RouteList
        routes={routes}
        emptyTitle="No hay recorridos publicados todavía."
        emptyBody="Cuando se publique el primero, aparece acá ordenado por puntuación."
      />
    </main>
  );
}
