import { DownloadRouteButton } from "@/features/offline";

interface OfflineSectionProps {
  slug: string;
  title: string;
}

/** Offline section of the detail page: the download-for-offline card. */
export function OfflineSection({ slug, title }: OfflineSectionProps) {
  return (
    <section className="mt-8 rounded-sm bg-paper-raised p-4 shadow-soft" aria-labelledby="offline">
      <h2 id="offline" className="font-display text-lg font-semibold">Sin señal en el camino</h2>
      <p className="mt-1 text-sm text-ink-soft">Guardá paradas y notas en el celular. El mapa necesita conexión.</p>
      <div className="mt-3">
        <DownloadRouteButton route={{ slug, title }} />
      </div>
    </section>
  );
}
