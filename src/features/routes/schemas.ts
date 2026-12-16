import { z } from "zod";
import type { RouteType } from "@/shared/types";
import type { ExploreFilters, SortOption } from "./queries";

const routeTypeSchema = z.enum([
  "green", "food", "culture", "sport", "viewpoint", "heritage", "other", "mixed",
]);

export const exploreParamsSchema = z.object({
  pagina: z.coerce.number().int().min(1).max(50).optional(),
  tipo: routeTypeSchema.optional(),
  modo: z.enum(["walk", "drive", "mixed"]).optional(),
  "min-min": z.coerce.number().int().min(0).optional(),
  "max-min": z.coerce.number().int().min(0).optional(),
  "min-paradas": z.coerce.number().int().min(1).optional(),
  "max-paradas": z.coerce.number().int().min(1).optional(),
  "min-puntaje": z.coerce.number().min(1).max(5).optional(),
  orden: z.enum(["mejor-puntuados", "recientes", "mas-completados", "mas-cortos"]).optional(),
});

export type ExploreParams = z.infer<typeof exploreParamsSchema>;

/** Parses and flattens searchParams values (strings or arrays). */
export function parseSearchParams(
  params: Record<string, string | string[] | undefined>,
): ExploreParams {
  const flat = Object.fromEntries(
    Object.entries(params).map(([key, value]) => [key, Array.isArray(value) ? value[0] : value]),
  );
  const parsed = exploreParamsSchema.safeParse(flat);
  return parsed.success ? parsed.data : {};
}


export function paramsToFilters(params: ExploreParams): ExploreFilters {
  return {
    type: params.tipo as RouteType | undefined,
    mode: params.modo,
    minMinutes: params["min-min"],
    maxMinutes: params["max-min"],
    minStops: params["min-paradas"],
    maxStops: params["max-paradas"],
    minRating: params["min-puntaje"],
    sort: mapSort(params.orden),
    page: params.pagina,
  };
}

function mapSort(orden?: string): SortOption {
  switch (orden) {
    case "recientes": return "recent";
    case "mas-completados": return "most_completed";
    case "mas-cortos": return "shortest";
    default: return "best_rated";
  }
}
