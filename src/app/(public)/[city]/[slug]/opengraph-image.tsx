import { ImageResponse } from "next/og";
import { getRouteBySlug } from "@/features/routes";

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
  const trace = traceOf(route?.stops ?? []);

  return new ImageResponse(
    <OgCanvas title={route?.title ?? "Trazo"} stopCount={trace.count} trace={trace.d} end={lastPoint(trace.d)} />,
    size,
  );
}

async function loadRoute(city: string, slug: string) {
  const result = await getRouteBySlug(city, slug);
  return { route: result.ok ? result.route : null };
}

interface OgCanvasProps {
  title: string;
  stopCount: number;
  trace: string;
  end: { x: number; y: number };
}

const CANVAS_STYLE = {
  width: "100%",
  height: "100%",
  display: "flex",
  flexDirection: "column",
  justifyContent: "space-between",
  background: "#F4EFE6",
  padding: "72px",
} as const;

function OgCanvas({ title, stopCount, trace, end }: OgCanvasProps) {
  return (
    <div style={CANVAS_STYLE}>
      <div style={{ display: "flex", color: "#1C1B18", fontSize: 24, letterSpacing: 2 }}>
        TRAZO
      </div>
      <TraceSvg trace={trace} end={end} />
      <TitleBlock title={title} stopCount={stopCount} />
    </div>
  );
}

function TraceSvg({ trace, end }: { trace: string; end: { x: number; y: number } }) {
  return (
    <svg width={1080} height={320} viewBox="0 0 1080 320">
      <path d={trace} stroke="#1C1B18" strokeWidth={10} fill="none" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={end.x} cy={end.y} r={26} fill="#B4501E" />
    </svg>
  );
}

function TitleBlock({ title, stopCount }: { title: string; stopCount: number }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", color: "#1C1B18" }}>
      <div style={{ fontSize: 56, fontWeight: 700 }}>{title}</div>
      <div style={{ fontSize: 28, color: "#6B6560" }}>{`${stopCount} paradas · para recorrer a pie`}</div>
    </div>
  );
}

interface TraceData {
  d: string;
  count: number;
}

function traceOf(stops: { placeLat: number; placeLng: number }[]): TraceData {
  const points = stops.map((s) => ({ lat: s.placeLat, lng: s.placeLng }));
  return { d: tracePath(points), count: stops.length };
}

function tracePath(points: { lat: number; lng: number }[]): string {
  const width = 1080;
  const height = 320;
  if (points.length === 0) return "";
  const lats = points.map((p) => p.lat);
  const lngs = points.map((p) => p.lng);
  const minLat = Math.min(...lats);
  const minLng = Math.min(...lngs);
  const spanLat = Math.max(Math.max(...lats) - minLat, 0.0001);
  const spanLng = Math.max(Math.max(...lngs) - minLng, 0.0001);
  const pad = 40;
  return points
    .map((p, i) => {
      const x = pad + ((p.lng - minLng) / spanLng) * (width - pad * 2);
      const y = height - pad - ((p.lat - minLat) / spanLat) * (height - pad * 2);
      return `${i === 0 ? "M" : "L"}${Math.round(x)},${Math.round(y)}`;
    })
    .join(" ");
}

function lastPoint(d: string): { x: number; y: number } {
  const last = d.split(" ").pop() ?? "";
  const [x, y] = last.slice(1).split(",").map(Number);
  return { x: x || 0, y: y || 0 };
}
