/**
 * RouteTrace: SVG polyline of the route's stops, normalized coordinates,
 * numbered points (SPEC section 7 identity motif). Pure component, no map.
 */
import type { RouteStopDetail } from "../types";

interface RouteTraceProps {
  stops: Pick<RouteStopDetail, "placeLat" | "placeLng" | "position">[];
  className?: string;
}

const WIDTH = 300;
const HEIGHT = 160;
const PADDING = 18;

export function RouteTrace({ stops, className = "" }: RouteTraceProps) {
  const points = normalize(stops);
  if (points.length === 0) {
    return <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className={className} aria-hidden="true" />;
  }

  const path = points.map((p, i) => `${i === 0 ? "M" : "L"}${p.x},${p.y}`).join(" ");

  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      className={className}
      role="img"
      aria-label={`Trazado del recorrido con ${stops.length} paradas`}
    >
      <path d={path} fill="none" stroke="var(--ink)" strokeWidth="1.5" strokeDasharray="4 3" />
      {points.map((p, i) => (
        <g key={i}>
          <circle cx={p.x} cy={p.y} r="7" fill="var(--paper)" stroke="var(--accent)" strokeWidth="1.5" />
          <text x={p.x} y={p.y + 3.5} textAnchor="middle" fontSize="8" fontWeight="600" fill="var(--ink)">
            {i + 1}
          </text>
        </g>
      ))}
    </svg>
  );
}

interface NormalizedPoint { x: number; y: number }

function normalize(
  stops: Pick<RouteStopDetail, "placeLat" | "placeLng">[],
): NormalizedPoint[] {
  if (stops.length === 0) return [];

  const lats = stops.map((s) => s.placeLat);
  const lngs = stops.map((s) => s.placeLng);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs);
  const maxLng = Math.max(...lngs);

  // Degenerate route (single stop or collinear): give the axis a minimal span
  const latSpan = maxLat - minLat || 0.002;
  const lngSpan = maxLng - minLng || 0.002;

  return stops.map((stop) => ({
    x: PADDING + ((stop.placeLng - minLng) / lngSpan) * (WIDTH - 2 * PADDING),
    y:
      HEIGHT -
      PADDING -
      ((stop.placeLat - minLat) / latSpan) * (HEIGHT - 2 * PADDING),
  }));
}
