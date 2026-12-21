import { formatMinutes } from "@/shared/lib/geo";
import { MIN_RATINGS_FOR_RANKING } from "@/shared/config";

const TYPE_LABELS: Record<string, string> = {
  green: "Verde",
  food: "Gastronomía",
  culture: "Cultura",
  sport: "Deporte",
  viewpoint: "Miradores",
  heritage: "Patrimonio",
  other: "Otros",
  mixed: "Mixto",
};

const MODE_LABELS: Record<string, string> = {
  walk: "a pie",
  drive: "en auto",
  mixed: "a pie y en auto",
};

export function typeLabel(type: string | null): string {
  if (!type) return TYPE_LABELS.mixed;
  return TYPE_LABELS[type] ?? TYPE_LABELS.mixed;
}

export function modeLabel(mode: string): string {
  return MODE_LABELS[mode] ?? MODE_LABELS.walk;
}

/** ≈ 2 h 30 min, rounded to 5 minutes as SPEC section 2.5 requires. */
export function formatDuration(totalMinutes: number): string {
  return formatMinutes(totalMinutes);
}

/** 4,6 (23), per SPEC section 7. "Nuevo" below the ranking minimum. */
export function formatRating(avg: number | null, count: number): string {
  if (avg === null || count < MIN_RATINGS_FOR_RANKING) return "Nuevo";
  return `★ ${avg.toLocaleString("es-AR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} (${count})`;
}

export function isBelowRankingMin(count: number): boolean {
  return count < MIN_RATINGS_FOR_RANKING;
}
