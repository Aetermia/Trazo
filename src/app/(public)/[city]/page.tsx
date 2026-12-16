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
      <ModeFilterChips city={city} searchParams={await searchParams} />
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


const MODE_OPTIONS = [
  { value: undefined, label: "Todos" },
  { value: "walk", label: "A pie" },
  { value: "drive", label: "En auto" },
  { value: "mixed", label: "Combinado" },
] as const;

/** Mode filter (SPEC v2 S10): plain links so it works without JS. */
function ModeFilterChips({
  city,
  searchParams,
}: {
  city: string;
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const current = flatten(searchParams).modo;
  return (
    <nav className="mt-3 flex flex-wrap gap-2" aria-label="Filtrar por modo">
      {MODE_OPTIONS.map((option) => (
        <ModeChip
          key={option.label}
          city={city}
          searchParams={searchParams}
          option={option}
          active={(current ?? undefined) === option.value}
        />
      ))}
    </nav>
  );
}

function ModeChip({
  city,
  searchParams,
  option,
  active,
}: {
  city: string;
  searchParams: Record<string, string | string[] | undefined>;
  option: (typeof MODE_OPTIONS)[number];
  active: boolean;
}) {
  const search = new URLSearchParams(entriesWithout(searchParams, "pagina", "modo"));
  if (option.value) search.set("modo", option.value);
  const href = `/${city}${search.size > 0 ? `?${search}` : ""}`;
  return (
    <Link
      href={href}
      aria-current={active ? "true" : undefined}
      className={`rounded-full border px-3 py-1.5 text-sm ${
        active ? "border-accent bg-accent text-accent-ink" : "border-line text-ink-soft hover:border-accent"
      }`}
    >
      {option.label}
    </Link>
  );
}

function flatten(params: Record<string, string | string[] | undefined>): Record<string, string> {
  return Object.fromEntries(
    Object.entries(params).map(([key, value]) => [key, Array.isArray(value) ? value[0] : value ?? ""]),
  );
}

function entriesWithout(
  params: Record<string, string | string[] | undefined>,
  ...keys: string[]
): [string, string][] {
  return Object.entries(flatten(params))
    .filter(([key, value]) => !keys.includes(key) && value !== "")
    .map(([key, value]) => [key, value] as [string, string]);
}
