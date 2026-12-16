/**
 * TRAZO wordmark (S7 identity motif, redrawn after the user's reference):
 * staggered letters — TR and O in ink, a big A (raised) and Z (dropped) in
 * the brand accent — with a dashed trace that starts at an origin pin,
 * weaves between the letters with waypoint dots and ends at an orange
 * destination pin marked with an X.
 */
const INK = "#1C1B18";
const ACCENT = "#B4501E";
const fontFamily = "Arial Black, Arial, Helvetica, sans-serif";

export function TrazoLogo({ className = "h-28" }: { className?: string }) {
  return (
    <svg viewBox="0 0 344 112" className={className} role="img" aria-label="Trazo">
      <Trace />
      <OriginPin />
      <DestinationPin />
      {/* staggered letters: TR + O in ink, big A (raised) and Z (dropped) in accent */}
      <text x="2" y="70" fontSize="62" fontWeight="900" fill={INK} fontFamily={fontFamily}>
        TR
      </text>
      <text x="98" y="72" fontSize="96" fontWeight="900" fill={ACCENT} fontFamily={fontFamily}>
        A
      </text>
      <text x="186" y="96" fontSize="96" fontWeight="900" fill={ACCENT} fontFamily={fontFamily}>
        Z
      </text>
      <text x="252" y="70" fontSize="68" fontWeight="900" fill={INK} fontFamily={fontFamily}>
        O
      </text>
    </svg>
  );
}

/** Dashed trace from the origin pin up to the destination pin, with two waypoint dots. */
function Trace() {
  return (
    <>
      <path
        d="M74 84 C 100 94, 128 92, 152 82 C 172 74, 184 62, 190 46 C 202 28, 232 20, 264 16"
        stroke={INK}
        strokeWidth="3.5"
        fill="none"
        strokeDasharray="6 8"
        strokeLinecap="round"
      />
      <circle cx="152" cy="82" r="5.5" fill="none" stroke={INK} strokeWidth="3" />
      <circle cx="190" cy="48" r="5.5" fill="none" stroke={INK} strokeWidth="3" />
    </>
  );
}

function PinBody({ cx, fill }: { cx: number; fill: string }) {
  return <path d={`M${cx} ${fill === INK ? 66 : 8} a10.5 10.5 0 0 1 10.5 10.5 c0 6 -4.5 10.5 -10.5 17 c-6 -6.5 -10.5 -11 -10.5 -17 a10.5 10.5 0 0 1 10.5 -10.5`} fill={fill} />;
}

function OriginPin() {
  return (
    <>
      <ellipse cx="62" cy="90" rx="12" ry="4" fill="none" stroke={INK} strokeWidth="2.5" />
      <PinBody cx={62} fill={INK} />
      <circle cx="62" cy="77" r="3.5" fill="#F4EFE6" />
    </>
  );
}

function DestinationPin() {
  return (
    <>
      <PinBody cx={274} fill={ACCENT} />
      <path d="M270 10.5 L278 18.5 M278 10.5 L270 18.5" stroke="#F4EFE6" strokeWidth="2.5" strokeLinecap="round" />
    </>
  );
}
