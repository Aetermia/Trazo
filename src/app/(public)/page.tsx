import Link from "next/link";
import { HomeHero } from "@/features/home";

// Public pages are fully data-driven: allow blocking render (Next 16 cacheComponents).
export const instant = false;

/**
 * Home (SPEC v2 entry): logo, "¿dónde querés buscar?" and the near-me
 * option. The Tandil listing stays one tap away.
 */
export default function LandingPage() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-between px-6 py-10">
      <header className="flex flex-col items-center gap-2 pt-6 text-ink">
        {/* eslint-disable-next-line @next/next/no-img-element -- transparent PNG wordmark, fixed size */}
        <img src="/trazo-logo.png" alt="Trazo" width={200} height={56} className="h-14 w-auto mix-blend-multiply" />
        <p className="text-sm text-ink-soft">Recorridos para conocer a pie</p>
      </header>

      <div className="w-full max-w-md">
        <HomeHero />
      </div>

      <footer className="pb-2">
        <Link href="/tandil" className="text-sm text-accent underline underline-offset-2">
          Ver los recorridos de Tandil
        </Link>
      </footer>
    </main>
  );
}
