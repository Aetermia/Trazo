import { HomeHero } from "@/features/home";

// Public pages are fully data-driven: allow blocking render (Next 16 cacheComponents).
export const instant = false;

/** Home (SPEC v2 entry): logo, search box and the near-me option. */
export default function LandingPage() {
  return (
    <main className="relative flex min-h-dvh flex-col items-center justify-between px-6 py-10">
      <header className="relative flex flex-col items-center gap-4 pt-10">
        <img src="/logo.svg" alt="Trazo" className="h-56" />
      </header>

      <div className="relative w-full max-w-md">
        <HomeHero />
      </div>

      <footer className="relative pb-2" />
    </main>
  );
}
