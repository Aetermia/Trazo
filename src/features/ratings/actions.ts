"use server";

import { z } from "zod";
import { authGuard } from "@/shared/lib";
import { createSsrClient } from "@/shared/lib/supabase-server";

const saveCompletionSchema = z.object({
  routeId: z.string().uuid(),
  routeVersion: z.coerce.number().int().min(1),
  stopIds: z.array(z.string().uuid()).min(1).max(100),
  rating: z.coerce.number().int().min(1).max(5).optional(),
  wouldRecommend: z.boolean().optional(),
});

const eventSchema = z.object({
  routeId: z.string().uuid(),
  event: z.enum(["started", "completed", "shared"]),
});

export type SaveCompletionResult =
  | { ok: true }
  | { ok: false; error: "unauthorized" | "invalid" | "own_route" };

export type RouteEventKind = "started" | "completed" | "shared";

type SupabaseServer = Awaited<ReturnType<typeof createSsrClient>>;
type ParsedCompletion = z.infer<typeof saveCompletionSchema>;

/**
 * Saves the completed walkthrough after login (SPEC v2 rule 6): every stop
 * of the route, the optional single rating, and the completed event.
 * Idempotent by upsert: repeating it never duplicates rows.
 */
export async function saveRouteCompletion(input: ParsedCompletion): Promise<SaveCompletionResult> {
  const session = await authGuard();
  if (!session.ok) return { ok: false, error: "unauthorized" };

  const parsed = saveCompletionSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid" };

  const supabase = await createSsrClient();
  const route = await routeFacts(supabase, parsed.data.routeId);
  if (!route || !sameStops(route.stopIds, parsed.data.stopIds)) return { ok: false, error: "invalid" };
  if (route.authorId === session.userId) return { ok: false, error: "own_route" };

  const { error: stopsError } = await supabase.from("stop_completions").upsert(
    route.stopIds.map((stopId) => ({ user_id: session.userId, stop_id: stopId })),
    { onConflict: "user_id,stop_id", ignoreDuplicates: true },
  );
  if (stopsError) return { ok: false, error: "invalid" };

  if (!(await saveRating(supabase, session.userId, parsed.data))) return { ok: false, error: "invalid" };

  await supabase.rpc("log_route_event", { target_route_id: parsed.data.routeId, kind: "completed" });
  return { ok: true };
}

/** The walk must cover exactly the route's current stops. */
function sameStops(routeStops: string[], marked: string[]): boolean {
  const set = new Set(marked);
  return routeStops.length > 0 && routeStops.every((id) => set.has(id));
}

async function routeFacts(supabase: SupabaseServer, routeId: string) {
  const [{ data: route }, { data: stops }] = await Promise.all([
    supabase.from("routes").select("author_id").eq("id", routeId).maybeSingle(),
    supabase.from("route_stops").select("id").eq("route_id", routeId),
  ]);
  if (!route) return null;
  return { authorId: route.author_id, stopIds: (stops ?? []).map((stop) => stop.id) };
}

async function saveRating(supabase: SupabaseServer, userId: string, data: ParsedCompletion): Promise<boolean> {
  if (data.rating === undefined) return true;
  const { error } = await supabase.from("route_ratings").upsert({
    route_id: data.routeId,
    user_id: userId,
    route_version: data.routeVersion,
    rating: data.rating,
    would_recommend: data.wouldRecommend ?? null,
  });
  return !error;
}

/**
 * Records a product event through the definer function: the database sets
 * the real user, deduplicates per day and caps anonymous bursts.
 */
export async function logRouteEvent(input: { routeId: string; event: RouteEventKind }): Promise<void> {
  const parsed = eventSchema.safeParse(input);
  if (!parsed.success) return;
  const supabase = await createSsrClient();
  await supabase.rpc("log_route_event", { target_route_id: parsed.data.routeId, kind: parsed.data.event });
}
