import Link from "next/link";

/** Small top bar for inner pages: logo home link plus an optional back link. */
export function SiteHeader({ back }: { back?: { href: string; label: string } }) {
  return (
    <header className="mx-auto flex w-full max-w-md items-center justify-between px-5 pt-5">
      {back ? (
        <Link href={back.href} className="inline-flex min-h-10 items-center gap-1 rounded-full bg-paper-raised px-4 text-sm text-ink-soft shadow-soft hover:text-accent">
          ← {back.label}
        </Link>
      ) : (
        <span />
      )}
      <Link href="/" aria-label="Trazo, inicio">
        {/* eslint-disable-next-line @next/next/no-img-element -- static SVG logo, no optimization needed */}
        <img src="/logo.svg" alt="Trazo" width={68} height={30} className="h-[30px] w-auto" />
      </Link>
    </header>
  );
}
