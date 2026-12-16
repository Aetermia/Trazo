import { ImageResponse } from "next/og";
import { getRouteBySlug, formatDuration, tracePathOf, lastPointOf } from "@/features/routes";
import type { RouteDetail } from "@/features/routes";

export const contentType = "image/png";
export const alt = "Story image of the route";

/** Story image (SPEC v2 S9): trace, title and duration at 1080×1920. */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ city: string; slug: string }> },
) {
  const { city, slug } = await params;
  const result = await getRouteBySlug(city, slug);
  const route = result.ok ? result.route : null;

  return new ImageResponse(<StoryCanvas route={route} />, { width: 1080, height: 1920 });
}

function StoryCanvas({ route }: { route: RouteDetail | null }) {
  const trace = tracePathOf(route?.stops ?? [], { width: 880, height: 900 });
  return (
    <div style={STORY_STYLE}>
      <div style={{ display: "flex", color: "#1C1B18", fontSize: 30, letterSpacing: 3 }}>
        TRAZO
      </div>
      <svg width={880} height={900} viewBox="0 0 880 900">
        <path
          d={trace.d}
          stroke="#1C1B18"
          strokeWidth={14}
          fill="none"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        <circle cx={lastPointOf(trace.d).x} cy={lastPointOf(trace.d).y} r={34} fill="#B4501E" />
      </svg>
      <StoryFooter route={route} />
    </div>
  );
}

function StoryFooter({ route }: { route: RouteDetail | null }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <div style={{ fontSize: 72, fontWeight: 700, color: "#1C1B18" }}>
        {route?.title ?? "Trazo"}
      </div>
      <div style={{ fontSize: 34, color: "#6B6560" }}>
        {`${route?.stopsCount ?? 0} paradas · ≈ ${formatDuration(route?.totalMinutes ?? 0)}`}
      </div>
    </div>
  );
}

const STORY_STYLE = {
  width: "100%",
  height: "100%",
  display: "flex",
  flexDirection: "column",
  justifyContent: "space-between",
  background: "#F4EFE6",
  padding: "96px 100px",
} as const;
