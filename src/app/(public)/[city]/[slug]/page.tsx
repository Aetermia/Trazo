import { notFound } from "next/navigation";
import Link from "next/link";
import { getRouteBySlug, RouteHeader, RouteComposition, StopList, routeMetadata, routeJsonLd } from "@/features/routes";
import type { RouteDetail, RouteStopDetail } from "@/features/routes";
import { RouteMap } from "@/features/map";
import { SiteHeader } from "@/shared/ui";
import type { Metadata } from "next";
import { OfflineSection } from "./offline-section";

// Public pages are fully data-driven: allow blocking render (Next 16 cacheComponents).
export const instant = false;

type Params = Promise<{ city: string; slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { city, slug } = await params;
  const result = await getRouteBySlug(city, slug);
  if (!result.ok) return {};
  return routeMetadata(result.route, city);
}

export default async function RouteDetailPage({ params }: { params: Params }) {
  const { city, slug } = await params;
  const result = await getRouteBySlug(city, slug);
  if (!result.ok) notFound();
  const route = result.route;

  return (
    <>
      <SiteHeader back={{ href: `/${city}`, label: "Recorridos" }} />
      <main className="mx-auto w-full max-w-md px-5 pb-32 pt-5">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: routeJsonLd(route, city) }} />
        <header>
          <RouteHeader route={route} />
        </header>
        <DetailSections route={route} />
        <OfflineSection slug={route.slug} title={route.title} />
      </main>
      <RecorrerBar slug={route.slug} />
    </>
  );
}

function DetailSections({ route }: { route: RouteDetail }) {
  return (
    <>
      <Section id="mapa" title="Mapa">
        <RouteMap stops={route.stops.map(toMapStop)} />
      </Section>
      <Section id="composicion" title="Qué vas a encontrar">
        <RouteComposition stops={route.stops} />
      </Section>
      <Section id="paradas" title="Paradas">
        <StopList stops={route.stops} />
      </Section>
    </>
  );
}

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section className="mt-8" aria-labelledby={id}>
      <h2 id={id} className="font-display text-xl font-semibold">{title}</h2>
      <div className="mt-3">{children}</div>
    </section>
  );
}

function toMapStop(stop: RouteStopDetail) {
  return { position: stop.position, lat: stop.placeLat, lng: stop.placeLng, name: stop.placeName };
}

/** Fixed bottom call to action: never covers content (main has bottom padding). */
function RecorrerBar({ slug }: { slug: string }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-[1000] bg-gradient-to-t from-paper via-paper/95 to-transparent px-5 pb-5 pt-8">
      <Link
        href={`/recorrer/${slug}`}
        className="mx-auto flex min-h-13 max-w-md items-center justify-center rounded-full bg-accent px-6 text-[16px] font-semibold text-accent-ink shadow-lift hover:brightness-110"
      >
        Empezar el recorrido →
      </Link>
    </div>
  );
}
