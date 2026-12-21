export type EditorMode = "walk" | "drive" | "mixed";

export interface EditorState {
  slug: string;
  citySlug?: string;
  title: string;
  description: string;
  mode: EditorMode;
  stops: EditorStop[];
}

export interface EditorStop {
  placeId: string;
  placeName: string;
  stayMinutes: number;
  note: string;
  /** How the leg INTO this stop is done (S4); walk for the first stop. */
  legMode: "walk" | "drive";
  reportsCount?: number;
  /** Coordinates for the drive suggestion and the duration preview. */
  lat?: number;
  lng?: number;
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function toRouteInput(state: EditorState) {
  return {
    slug: slugify(state.slug || state.title),
    title: state.title.trim(),
    citySlug: state.citySlug || undefined,
    description: state.description || undefined,
    mode: state.mode,
    stops: state.stops.map((stop, index) => ({
      placeId: stop.placeId,
      position: index + 1,
      stayMinutes: stop.stayMinutes,
      note: stop.note || undefined,
      legMode: index > 0 ? stop.legMode : undefined,
    })),
  };
}
