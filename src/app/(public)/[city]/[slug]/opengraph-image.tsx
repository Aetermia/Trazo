import { ImageResponse } from "next/og";
import { getRouteBySlug, tracePathOf, lastPointOf, formatDuration } from "@/features/routes";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Open Graph image of the route trace";

/** Dynamic OG image: warm paper background with the RouteTrace motif. */
export default async function OgImage({
  params,
}: {
  params: Promise<{ city: string; slug: string }>;
}) {
  const { city, slug } = await params;
  const { route } = await loadRoute(city, slug);
  const trace = tracePathOf(route?.stops ?? [], { width: 1080, height: 320 });
  const summary = route
    ? `${route.stopsCount} paradas · ≈ ${formatDuration(route.totalMinutes)} ${MODE[route.mode]}`
    : "Recorridos urbanos curados";

  return new ImageResponse(
    <OgCanvas title={route?.title ?? "Trazo"} summary={summary} trace={trace.d} end={lastPointOf(trace.d)} />,
    size,
  );
}

async function loadRoute(city: string, slug: string) {
  const result = await getRouteBySlug(city, slug);
  return { route: result.ok ? result.route : null };
}

const MODE = { walk: "a pie", drive: "en auto", mixed: "a pie y en auto" } as const;

interface OgCanvasProps {
  title: string;
  summary: string;
  trace: string;
  end: { x: number; y: number };
}

const CANVAS_STYLE = {
  width: "100%",
  height: "100%",
  display: "flex",
  flexDirection: "column",
  justifyContent: "space-between",
  background: "#F6F1E8",
  padding: "72px",
} as const;

function OgCanvas({ title, summary, trace, end }: OgCanvasProps) {
  return (
    <div style={CANVAS_STYLE}>
      <div style={{ display: "flex", color: "#1C1B18", fontSize: 24, letterSpacing: 2 }}>
        TRAZO
      </div>
      <TraceSvg trace={trace} end={end} />
      <TitleBlock title={title} summary={summary} />
    </div>
  );
}

function TraceSvg({ trace, end }: { trace: string; end: { x: number; y: number } }) {
  return (
    <svg width={1080} height={320} viewBox="0 0 1080 320">
      <path d={trace} stroke="#B9532A" strokeWidth={10} strokeDasharray="22 16" fill="none" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={end.x} cy={end.y} r={26} fill="#B4501E" />
    </svg>
  );
}

function TitleBlock({ title, summary }: { title: string; summary: string }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", color: "#1C1B18" }}>
      <div style={{ fontSize: 56, fontWeight: 700 }}>{title}</div>
      <div style={{ fontSize: 28, color: "#6B6560" }}>{summary}</div>
    </div>
  );
}
