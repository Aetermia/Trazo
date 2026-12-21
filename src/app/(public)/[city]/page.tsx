import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getCityBySlug, listPublishedRoutes, RouteList, parseSearchParams, paramsToFilters, PAGE_SIZE } from "@/features/routes";
import { SiteHeader } from "@/shared/ui";

// Public pages are fully data-driven: allow blocking render (Next 16 cacheComponents).
export const instant = false;

type SearchParams = Record<string, string | string[] | undefined>;

export async function generateMetadata({ params }: { params: Promise<{ city: string }> }): Promise<Metadata> {
  const city = await getCityBySlug((await params).city);
  if (!city) return {};
  return {
    title: `Recorridos en ${city.name}`,
    description: `Recorridos curados para conocer ${city.name}, parada por parada.`,
    alternates: { canonical: `/${city.slug}` },
  };
}

export default async function ExplorePage({
  params,
  searchParams,
}: {
  params: Promise<{ city: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const { city: citySlug } = await params;
  const query = await searchParams;
  const { routes, cityName } = await loadExplore(citySlug, query);

  return (
    <>
      <SiteHeader back={{ href: "/", label: "Inicio" }} />
      <main className="mx-auto flex w-full max-w-md flex-col px-5 pb-12 pt-6">
        <ExploreIntro cityName={cityName} />
        <ModeFilterChips city={citySlug} searchParams={query} />
        <div className="mt-5">
          <RouteList
            routes={routes}
            emptyTitle="Ningún recorrido coincide con ese filtro."
            emptyBody="Probá con otro modo, o volvé pronto: estamos sumando recorridos."
          />
        </div>
        <NextPageLink city={citySlug} searchParams={query} shown={routes.length} />
      </main>
    </>
  );
}

async function loadExplore(citySlug: string, query: SearchParams) {
  const result = await listPublishedRoutes(citySlug, paramsToFilters(parseSearchParams(query)));
  if (!result.ok && result.error === "not_found") notFound();
  return { routes: result.ok ? result.routes : [], cityName: result.ok ? result.city.name : citySlug };
}

function ExploreIntro({ cityName }: { cityName: string }) {
  return (
    <>
      <p className="text-sm font-medium text-accent">Explorar</p>
      <h1 className="font-display text-[2rem] leading-tight font-semibold">Recorridos en {cityName}</h1>
      <p className="mt-1 text-[15px] text-ink-soft">Elegidos a mano, con orden, tiempos y notas de quien los armó.</p>
    </>
  );
}

function NextPageLink({ city, searchParams, shown }: { city: string; searchParams: SearchParams; shown: number }) {
  if (shown < PAGE_SIZE) return null;
  const flat = flatten(searchParams);
  const search = new URLSearchParams(entriesWithout(searchParams, "pagina"));
  search.set("pagina", String(Number(flat.pagina || 1) + 1));
  return (
    <nav className="mt-6 self-center" aria-label="Paginación del explorador">
      <Link href={`/${city}?${search.toString()}`} className="rounded-full border border-line-strong px-5 py-2.5 text-sm hover:border-accent">
        Ver más recorridos
      </Link>
    </nav>
  );
}

const MODE_OPTIONS = [
  { value: undefined, label: "Todos" },
  { value: "walk", label: "A pie" },
  { value: "drive", label: "En auto" },
  { value: "mixed", label: "Combinado" },
] as const;

/** Mode filter (SPEC v2 S10): plain links so it works without JS. */
function ModeFilterChips({ city, searchParams }: { city: string; searchParams: SearchParams }) {
  const current = flatten(searchParams).modo || undefined;
  return (
    <nav className="-mx-5 mt-5 flex gap-2 overflow-x-auto px-5 pb-1" aria-label="Filtrar por modo">
      {MODE_OPTIONS.map((option) => {
        const search = new URLSearchParams(entriesWithout(searchParams, "pagina", "modo"));
        if (option.value) search.set("modo", option.value);
        const active = current === option.value;
        return (
          <Link
            key={option.label}
            href={`/${city}${search.size > 0 ? `?${search}` : ""}`}
            aria-current={active ? "true" : undefined}
            className={`shrink-0 rounded-full px-4 py-2 text-sm font-medium transition ${
              active ? "bg-ink text-paper shadow-soft" : "bg-paper-raised text-ink-soft shadow-soft hover:text-accent"
            }`}
          >
            {option.label}
          </Link>
        );
      })}
    </nav>
  );
}

function flatten(params: SearchParams): Record<string, string> {
  return Object.fromEntries(
    Object.entries(params).map(([key, value]) => [key, Array.isArray(value) ? value[0] : value ?? ""]),
  );
}

function entriesWithout(params: SearchParams, ...keys: string[]): [string, string][] {
  return Object.entries(flatten(params)).filter(([key, value]) => !keys.includes(key) && value !== "");
}
