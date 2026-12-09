import Link from "next/link";
import { formatDuration } from "./format";
import type { RouteDetail } from "../types";

/** Shown when every stop was marked (SPEC section 2.7 completion screen). */
export function CompletedPanel({ route }: { route: RouteDetail }) {
  return (
    <div className="fixed inset-x-0 bottom-0 rounded-t-md border-t border-line bg-paper-raised p-6 pb-8 text-center shadow-[0_-4px_24px_rgba(28,27,24,0.18)]">
      <p className="font-display text-xl font-semibold">¡Recorrido completado!</p>
      <p className="tnum mt-1 text-sm text-ink-soft">
        {route.stopsCount} paradas · ≈ {formatDuration(route.totalMinutes)} en total
      </p>
      <Link
        href={`/tandil/${route.slug}`}
        className="mt-4 inline-flex min-h-11 items-center justify-center rounded-sm border border-accent bg-accent px-4 font-medium text-accent-ink"
      >
        Volver a la ficha
      </Link>
    </div>
  );
}
