import { HomeHero, TrazoLogo } from "@/features/home";
import Link from "next/link";

// Public pages are fully data-driven: allow blocking render (Next 16 cacheComponents).
export const instant = false;

/**
 * Home (SPEC v2 entry): satellite backdrop drifting slowly, logo, "¿dónde
 * querés buscar?" and the near-me option. The Tandil listing stays one tap
 * away.
 */
export default function LandingPage() {
  return (
    <main className="relative flex min-h-dvh flex-col items-center justify-between overflow-hidden px-6 py-10">
      <SatelliteBackdrop />
      <header className="relative flex flex-col items-center gap-3 pt-8">
        <TrazoLogo className="h-24 drop-shadow-[0_2px_12px_rgba(244,239,230,0.9)]" />
        <p className="text-sm text-ink-soft">Recorridos para conocer a pie</p>
      </header>

      <div className="relative w-full max-w-md">
        <HomeHero />
      </div>

      <footer className="relative pb-2">
        <Link href="/tandil" className="text-sm text-accent underline underline-offset-2">
          Ver los recorridos de Tandil
        </Link>
      </footer>
    </main>
  );
}

/** Blurred satellite tiles (Esri World Imagery) drifting slowly behind everything. */
function SatelliteBackdrop() {
  return (
    <div className="satellite-backdrop" aria-hidden="true">
      <div className="satellite-grid">
        <img src="/satellite/tile_0_0.jpg" alt="" width={256} height={256} />
        <img src="/satellite/tile_1_0.jpg" alt="" width={256} height={256} />
        <img src="/satellite/tile_0_1.jpg" alt="" width={256} height={256} />
        <img src="/satellite/tile_1_1.jpg" alt="" width={256} height={256} />
      </div>
    </div>
  );
}
