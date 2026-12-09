import { notFound } from "next/navigation";
import Link from "next/link";
import { getRouteBySlug, RouteHeader, RouteComposition, StopList, routeMetadata, routeJsonLd } from "@/features/routes";
import { RouteMap } from "@/features/map";
import type { Metadata } from "next";
import type { RouteStopDetail } from "@/features/routes";

// Public pages are fully data-driven: allow blocking render (Next 16 cacheComponents).
export const instant = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ city: string; slug: string }>;
}): Promise<Metadata> {
  const { city, slug } = await params;
  const result = await getRouteBySlug(city, slug);
  if (!result.ok) return {};
  return routeMetadata(result.route, city);
}

export default async function RouteDetailPage({
  params,
}: {
  params: Promise<{ city: string; slug: string }>;
}) {
  const { city, slug } = await params;
  const result = await getRouteBySlug(city, slug);
  if (!result.ok) notFound();

  return (
    <main className="mx-auto w-full max-w-md px-4 py-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: routeJsonLd(result.route, city) }}
      />
      <header>
        <RouteHeader route={result.route} />
      </header>
      <DetailSections route={result.route} />
      <OfflineSection
        slug={result.route.slug}
        title={result.route.title}
        stops={result.route.stops}
      />
      <RecorrerLink slug={result.route.slug} />
    </main>
  );
}

import { OfflineSection } from "./offline-section";

function DetailSections({ route }: { route: NonNullable<Awaited<ReturnType<typeof getRouteBySlug>>["route"]> }) {
  return (
    <>
      <section className="mt-5" aria-labelledby="mapa">
        <h2 id="mapa" className="font-display text-lg font-semibold">Mapa</h2>
        <div className="mt-2">
          <RouteMap stops={route.stops.map(toMapStop)} />
        </div>
      </section>

      <section className="mt-5" aria-labelledby="composicion">
        <h2 id="composicion" className="font-display text-lg font-semibold">Composición</h2>
        <div className="mt-2">
          <RouteComposition stops={route.stops} />
        </div>
      </section>
      <section className="mt-5" aria-labelledby="paradas">
        <h2 id="paradas" className="font-display text-lg font-semibold">Paradas</h2>
        <div className="mt-2">
          <StopList stops={route.stops} />
        </div>
      </section>
    </>
  );
}

function toMapStop(stop: RouteStopDetail) {
  return { position: stop.position, lat: stop.placeLat, lng: stop.placeLng, name: stop.placeName, stayMinutes: stop.stayMinutes };
}

function RecorrerLink({ slug }: { slug: string }) {
  return (
    <div className="sticky bottom-4 mt-6">
      <Link
        href={`/recorrer/${slug}`}
        className="flex min-h-11 items-center justify-center rounded-sm border border-accent bg-accent px-4 font-medium text-accent-ink"
      >
        Recorrer esta traza
      </Link>
    </div>
  );
}
