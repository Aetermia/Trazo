import { listPublishedRoutes, parseSearchParams, paramsToFilters, RouteList } from "@/features/routes";

// Public pages are fully data-driven: allow blocking render (Next 16 cacheComponents).
export const instant = false;

export default async function CityExplorePage({
  params,
  searchParams,
}: {
  params: Promise<{ city: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { city } = await params;
  const filters = paramsToFilters(parseSearchParams(await searchParams));
  const result = await listPublishedRoutes(city, filters);
  const routes = result.ok ? result.routes : [];

  return (
    <main className="mx-auto w-full max-w-md px-4 py-6">
      <h1 className="font-display text-2xl font-semibold">Explorar recorridos</h1>
      <div className="mt-4">
        <RouteList
          routes={routes}
          emptyTitle="Ningún recorrido coincide con esos filtros."
          emptyBody="Probá quitar un filtro, o volvé cuando se publiquen nuevos recorridos."
        />
      </div>
    </main>
  );
}
