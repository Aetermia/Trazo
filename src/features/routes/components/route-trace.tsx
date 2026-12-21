/**
 * RouteTrace: SVG polyline of the route's stops with real proportions,
 * numbered points (SPEC section 7 identity motif). Pure component, no map.
 */
import { projectStops } from "../domain";

interface TraceInput {
  lat: number;
  lng: number;
}

interface RouteTraceProps {
  stops: TraceInput[];
  className?: string;
}

const WIDTH = 300;
const HEIGHT = 160;

export function RouteTrace({ stops, className = "" }: RouteTraceProps) {
  const points = projectStops(
    stops.map((stop) => ({ placeLat: stop.lat, placeLng: stop.lng })),
    { width: WIDTH, height: HEIGHT, pad: 22 },
  );
  if (points.length === 0) {
    return <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className={className} aria-hidden="true" />;
  }
  const path = points.map((p, i) => `${i === 0 ? "M" : "L"}${p.x},${p.y}`).join(" ");

  return (
    <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className={className} role="img" aria-label={`Trazado del recorrido con ${stops.length} paradas`}>
      <path d={path} fill="none" stroke="var(--accent)" strokeWidth="2" strokeDasharray="5 4" strokeLinecap="round" strokeLinejoin="round" />
      {points.map((p, i) => (
        <g key={i}>
          <circle cx={p.x} cy={p.y} r="8.5" fill={i === 0 ? "var(--accent)" : "var(--paper-raised)"} stroke="var(--accent)" strokeWidth="1.8" />
          <text x={p.x} y={p.y + 3.4} textAnchor="middle" fontSize="9" fontWeight="700" fill={i === 0 ? "var(--accent-ink)" : "var(--ink)"}>
            {i + 1}
          </text>
        </g>
      ))}
    </svg>
  );
}
