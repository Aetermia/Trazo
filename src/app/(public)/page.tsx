import { HomeHero } from "@/features/home";
import { listCities } from "@/features/routes";

// Public pages are fully data-driven: allow blocking render (Next 16 cacheComponents).
export const instant = false;

/** Home (SPEC v2 entry): logo, near-me, covered cities and search. */
export default async function LandingPage() {
  const cities = await listCities();
  return (
    <main className="relative flex min-h-dvh flex-col items-center px-6 pb-10 pt-14">
      <header className="flex flex-col items-center text-center">
        {/* eslint-disable-next-line @next/next/no-img-element -- static SVG logo, no optimization needed */}
        <img src="/logo.svg" alt="Trazo" width={280} height={123} className="h-auto w-[260px]" />
        <p className="font-display mt-6 max-w-xs text-[1.6rem] leading-snug text-ink">
          Conocé la ciudad <span className="text-accent italic">parada por parada</span>
        </p>
        <p className="mt-3 max-w-xs text-[15px] text-ink-soft">
          Recorridos armados a mano, con orden, tiempos y notas de quien los hizo.
        </p>
      </header>

      <div className="mt-10 w-full max-w-md">
        <HomeHero cities={cities.map((city) => ({ slug: city.slug, name: city.name }))} />
      </div>
    </main>
  );
}
