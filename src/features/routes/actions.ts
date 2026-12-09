"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { authGuard } from "@/shared/lib";
import { createSsrClient } from "@/shared/lib/supabase-server";

type UpsertFail = "unexpected" | "slug_taken";
type SupabaseServer = Awaited<ReturnType<typeof createSsrClient>>;

const routeInputSchema = z.object({
  slug: z
    .string()
    .trim()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "slug"),
  title: z.string().trim().min(1).max(80),
  description: z.string().trim().max(1500).optional(),
  stops: z.array(
    z.object({
      // guid, not uuid: seeded places use zero-prefixed ids that strict
      // uuid (RFC version nibble) would reject.
      placeId: z.string().guid(),
      position: z.number().int().positive(),
      stayMinutes: z.number().int().min(5).max(480),
      note: z.string().max(1000).optional(),
    }),
  ),
});

export type RouteInput = z.infer<typeof routeInputSchema>;

export type SaveRouteResult =
  | { ok: true; slug: string }
  | { ok: false; error: "unauthorized" | "invalid" | "slug_taken" | "unexpected" };

/** Creates or updates a draft route; publication validates SPEC section 2.8. */
export async function saveDraftRoute(input: RouteInput): Promise<SaveRouteResult> {
  const session = await authGuard();
  if (!session.ok) return { ok: false, error: "unauthorized" };

  const parsed = routeInputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid" };

  const supabase = await createSsrClient();
  const routeId = await resolveRouteId(supabase, session.userId, parsed.data);
  if (typeof routeId !== "string") {
    return { ok: false, error: routeId === "slug_taken" ? "slug_taken" : "unexpected" };
  }

  const stopsOk = await replaceStops(supabase, routeId, parsed.data.stops);
  if (!stopsOk) return { ok: false, error: "unexpected" };

  revalidatePath("/cuenta");
  return { ok: true, slug: parsed.data.slug };
}


async function resolveRouteId(
  supabase: SupabaseServer,
  userId: string,
  input: RouteInput,
): Promise<string | UpsertFail> {
  const cityId = await firstCityId(supabase);
  if (!cityId) return "unexpected";

  const existing = await supabase
    .from("routes")
    .select("id, author_id")
    .eq("slug", input.slug)
    .maybeSingle();

  if (existing.error) return "unexpected";
  if (existing.data && existing.data.author_id !== userId) return "slug_taken";

  const values = {
    city_id: cityId,
    author_id: userId,
    slug: input.slug,
    title: input.title,
    description: input.description ?? null,
  };
  const id = await upsertRoute(supabase, existing.data?.id, values);
  return id ?? "unexpected";
}



async function firstCityId(supabase: SupabaseServer): Promise<string | null> {
  const { data } = await supabase.from("cities").select("id").limit(1);
  return data?.[0]?.id ?? null;
}

async function upsertRoute(
  supabase: SupabaseServer,
  existingId: string | undefined,
  values: { city_id: string; author_id: string; slug: string; title: string; description: string | null },
) {
  if (existingId) {
    const { error } = await supabase.from("routes").update(values).eq("id", existingId);
    if (error) return null;
    return existingId;
  }
  const { data, error } = await supabase
    .from("routes")
    .insert({ ...values, status: "draft" })
    .select("id")
    .single();
  if (error) return null;
  return data.id;
}

async function replaceStops(
  supabase: SupabaseServer,
  routeId: string,
  stops: RouteInput["stops"],
): Promise<boolean> {
  const { error: deleteError } = await supabase
    .from("route_stops")
    .delete()
    .eq("route_id", routeId);
  if (deleteError) return false;

  if (stops.length === 0) return true;
  const { error } = await supabase
    .from("route_stops")
    .insert(
      stops.map((stop) => ({
        route_id: routeId,
        place_id: stop.placeId,
        position: stop.position,
        stay_minutes: stop.stayMinutes,
        note: stop.note ?? null,
      })),
    );
  return !error;
}


