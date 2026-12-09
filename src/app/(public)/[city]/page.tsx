// Public pages are fully data-driven: allow blocking render (Next 16 cacheComponents).
import Link from "next/link";
import { listPublishedRoutes, RouteList, parseSearchParams, paramsToFilters, PAGE_SIZE } from "@/features/routes";

export const instant = false;

export default async function ExplorePage({
  params,
  searchParams,
}: {
  params: Promise<{ city: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { city } = await params;
  const parsed = parseSearchParams(await searchParams);
  const filters = paramsToFilters(parsed);
  const result = await listPublishedRoutes(city, filters);
  const routes = result.ok ? result.routes : [];

  return (
    <main className="mx-auto flex w-full max-w-md flex-col px-4 py-6">
      <h1 className="font-display text-2xl font-semibold">Explorar recorridos</h1>
      <div className="mt-4">
        <RouteList
          routes={routes}
          emptyTitle="Ningún recorrido coincide con esos filtros."
          emptyBody="Probá quitar un filtro, o volvé cuando se publiquen nuevos recorridos."
        />
      </div>
      <NextPageLink city={city} searchParams={await searchParams} shown={routes.length} />
    </main>
  );
}

function NextPageLink({
  city,
  searchParams,
  shown,
}: {
  city: string;
  searchParams: Record<string, string | string[] | undefined>;
  shown: number;
}) {
  if (shown < PAGE_SIZE) return null;
  const search = new URLSearchParams(
    Object.entries(searchParams)
      .filter(([key]) => key !== "pagina")
      .map(([key, value]) => [key, Array.isArray(value) ? value[0] : value ?? ""] as [string, string]),
  );
  const current = Number((Array.isArray(searchParams.pagina) ? searchParams.pagina[0] : searchParams.pagina) ?? 1);
  search.set("pagina", String(current + 1));
  return (
    <nav className="mt-6 self-center" aria-label="Paginación del explorador">
      <Link
        href={`/${city}?${search.toString()}`}
        className="text-sm text-accent underline underline-offset-2"
      >
        Ver más recorridos
      </Link>
    </nav>
  );
}
