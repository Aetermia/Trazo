import { ImageResponse } from "next/og";
import { getRouteBySlug, formatDuration, tracePathOf, lastPointOf, firstPointOf } from "@/features/routes";
import type { RouteDetail } from "@/features/routes";

export const contentType = "image/png";
export const alt = "Story image of the route";

const PAPER = "#F6F1E8";
const INK = "#1F1D1A";
const ACCENT = "#B9532A";
const MODE = { walk: "a pie", drive: "en auto", mixed: "a pie y en auto" } as const;

/** Story image (SPEC v2 S9): trace, title and duration at 1080×1920. */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ city: string; slug: string }> },
) {
  const { city, slug } = await params;
  const result = await getRouteBySlug(city, slug);
  if (!result.ok) return new Response("Not found", { status: 404 });
  return new ImageResponse(<StoryCanvas route={result.route} />, { width: 1080, height: 1920 });
}

function StoryCanvas({ route }: { route: RouteDetail }) {
  const trace = tracePathOf(route.stops, { width: 880, height: 1000, pad: 60 });
  const start = firstPointOf(trace.d);
  const end = lastPointOf(trace.d);
  return (
    <div style={STORY_STYLE}>
      <div style={{ display: "flex", justifyContent: "space-between", color: INK, fontSize: 34, letterSpacing: 6 }}>
        <span>TRAZO</span>
        <span style={{ color: ACCENT }}>{`${route.stopsCount} PARADAS`}</span>
      </div>
      <svg width={880} height={1000} viewBox="0 0 880 1000">
        <path d={trace.d} stroke={ACCENT} strokeWidth={14} strokeDasharray="28 22" fill="none" strokeLinejoin="round" strokeLinecap="round" />
        <circle cx={start.x} cy={start.y} r={30} fill={PAPER} stroke={INK} strokeWidth={10} />
        <circle cx={end.x} cy={end.y} r={36} fill={ACCENT} />
      </svg>
      <StoryFooter route={route} />
    </div>
  );
}

function StoryFooter({ route }: { route: RouteDetail }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      <div style={{ fontSize: 84, fontWeight: 700, color: INK, lineHeight: 1.05 }}>{route.title}</div>
      <div style={{ display: "flex", fontSize: 38, color: "#5A554C" }}>
        {`≈ ${formatDuration(route.totalMinutes)} ${MODE[route.mode]}`}
      </div>
      <div style={{ display: "flex", marginTop: 24, fontSize: 30, color: ACCENT }}>Recorrelo con Trazo ↗</div>
    </div>
  );
}

const STORY_STYLE = {
  width: "100%",
  height: "100%",
  display: "flex",
  flexDirection: "column",
  justifyContent: "space-between",
  background: PAPER,
  padding: "110px 100px",
} as const;
