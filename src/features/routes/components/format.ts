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

export function typeLabel(type: string | null): string {
  if (!type) return TYPE_LABELS.mixed;
  return TYPE_LABELS[type] ?? TYPE_LABELS.mixed;
}

/** ≈ 2 h 30 min, per SPEC section 2.5 */
export function formatDuration(totalMinutes: number): string {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = Math.round(totalMinutes % 60);
  if (hours === 0) return `${minutes} min`;
  if (minutes === 0) return `${hours} h`;
  return `${hours} h ${minutes} min`;
}

/** 4,6 (23), per SPEC section 7. Empty when below the ranking minimum. */
export function formatRating(avg: number | null, count: number): string {
  if (avg === null || count < MIN_RATINGS) return "Nuevo";
  return `${avg.toLocaleString("es-AR", { minimumFractionDigits: 1 })} (${count})`;
}

export function isBelowRankingMin(count: number): boolean {
  return count < MIN_RATINGS;
}

const MIN_RATINGS = 5;
