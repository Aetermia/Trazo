/**
 * TRAZO wordmark (S7 identity motif, redrawn after the user's reference):
 * near-uniform letters — TR and O in ink, A and Z slightly larger in the
 * brand accent — with a dashed trace that runs below the wordmark from an
 * ink origin pin, through two waypoint dots, up to an accent destination
 * pin marked with an X.
 */
const INK = "#1C1B18";
const ACCENT = "#B4501E";
const fontFamily = "Arial Black, Arial, Helvetica, sans-serif";

function Letter({ at, size, fill, children }: { at: number; size: number; fill: string; children: string }) {
  return (
    <text x={at} y={72} fontSize={size} fontWeight={900} fill={fill} fontFamily={fontFamily}>
      {children}
    </text>
  );
}

export function TrazoLogo({ className = "h-36" }: { className?: string }) {
  return (
    <svg viewBox="0 0 322 118" className={className} role="img" aria-label="Trazo">
      <Trace />
      <OriginPin />
      <DestinationPin />
      {/* near-uniform letters: A and Z just a touch bigger */}
      <Letter at={4} size={68} fill={INK}>TR</Letter>
      <Letter at={106} size={78} fill={ACCENT}>A</Letter>
      <Letter at={170} size={78} fill={ACCENT}>Z</Letter>
      <Letter at={236} size={68} fill={INK}>O</Letter>
    </svg>
  );
}

/** Dashed trace below the wordmark, from the origin pin up to the destination pin. */
function Trace() {
  return (
    <>
      <path
        d="M66 88 C 90 98, 130 100, 165 96 C 200 92, 260 94, 296 76 C 308 68, 310 50, 302 34"
        stroke={INK}
        strokeWidth="3.5"
        fill="none"
        strokeDasharray="6 8"
        strokeLinecap="round"
      />
      <circle cx="130" cy="97" r="5.5" fill="none" stroke={INK} strokeWidth="3" />
      <circle cx="215" cy="92" r="5.5" fill="none" stroke={INK} strokeWidth="3" />
    </>
  );
}

function OriginPin() {
  return (
    <>
      <ellipse cx="58" cy="98" rx="12" ry="4" fill="none" stroke={INK} strokeWidth="2.5" />
      <path d="M58 64 a10.5 10.5 0 0 1 10.5 10.5 c0 6 -4.5 10.5 -10.5 17 c-6 -6.5 -10.5 -11 -10.5 -17 a10.5 10.5 0 0 1 10.5 -10.5" fill={INK} />
      <circle cx="58" cy="75" r="3.5" fill="#F4EFE6" />
    </>
  );
}

function DestinationPin() {
  return (
    <>
      <path d="M300 2 a11 11 0 0 1 11 11 c0 6.5 -5 11.5 -11 19 c-6 -7.5 -11 -12.5 -11 -19 a11 11 0 0 1 11 -11" fill={ACCENT} />
      <path d="M296 8.5 L304 16.5 M304 8.5 L296 16.5" stroke="#F4EFE6" strokeWidth="2.5" strokeLinecap="round" />
    </>
  );
}
