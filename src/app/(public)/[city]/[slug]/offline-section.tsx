import { DownloadRouteButton } from "@/features/offline";

interface OfflineSectionProps {
  slug: string;
  title: string;
}

/** Offline section of the detail page: the download-for-offline card. */
export function OfflineSection({ slug, title }: OfflineSectionProps) {
  return (
    <section className="mt-5" aria-labelledby="offline">
      <h2 id="offline" className="font-display text-lg font-semibold">Offline</h2>
      <div className="mt-2">
        <DownloadRouteButton route={{ slug, title }} />
      </div>
    </section>
  );
}
