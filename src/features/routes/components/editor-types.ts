export interface EditorState {
  slug: string;
  title: string;
  description: string;
  stops: EditorStop[];
}

export interface EditorStop {
  placeId: string;
  placeName: string;
  stayMinutes: number;
  note: string;
  reportsCount?: number;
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
    title: state.title,
    description: state.description || undefined,
    stops: state.stops.map((stop, index) => ({
      placeId: stop.placeId,
      position: index + 1,
      stayMinutes: stop.stayMinutes,
      note: stop.note || undefined,
    })),
  };
}
