import { DownloadRouteButton } from "@/features/offline";
import type { RouteStopDetail } from "@/features/routes";

interface OfflineSectionProps {
  slug: string;
  title: string;
  stops: RouteStopDetail[];
}

/** Offline section of the detail page: the download-for-offline card. */
export function OfflineSection({ slug, title, stops }: OfflineSectionProps) {
  return (
    <section className="mt-5" aria-labelledby="offline">
      <h2 id="offline" className="font-display text-lg font-semibold">Offline</h2>
      <div className="mt-2">
        <DownloadRouteButton
          route={{
            slug,
            title,
            points: stops.map((stop) => ({ lat: stop.placeLat, lng: stop.placeLng })),
            tileBaseUrl: "https://tile.openstreetmap.org",
          }}
        />
      </div>
    </section>
  );
}
