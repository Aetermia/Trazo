/**
 * TRAZO wordmark (S7 identity motif, redrawn): heavy sans letters, the A and
 * Z in the brand accent, and a dashed trace that dips under the Z, curves up
 * between Z and O and ends in a small X above the O.
 */
const letterStyle = {
  fontSize: 76,
  fontWeight: 900,
  fontFamily: "Arial Black, Arial, Helvetica, sans-serif",
  letterSpacing: 1,
} as const;

const INK = "#1C1B18";
const ACCENT = "#B4501E";

export function TrazoLogo({ className = "h-24" }: { className?: string }) {
  return (
    <svg viewBox="0 0 320 92" className={className} role="img" aria-label="Trazo">
      {/* trace drawn first so the letters sit on top where they cross */}
      <path
        d="M146 84 C 170 92, 200 88, 214 72 C 230 54, 244 40, 258 12"
        stroke={INK}
        strokeWidth="3.5"
        fill="none"
        strokeDasharray="6 8"
        strokeLinecap="round"
      />
      <path d="M254 2 L270 16 M274 0 L268 18" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
      <text x="0" y="66" {...letterStyle}>
        <tspan fill={INK}>TR</tspan>
        <tspan fill={ACCENT}>AZ</tspan>
        <tspan fill={INK}>O</tspan>
      </text>
    </svg>
  );
}
