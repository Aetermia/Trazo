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
  | { ok: false; error: "unauthorized" | "invalid" };

export type RouteEventKind = "started" | "completed" | "shared";

/**
 * Saves the completed walkthrough after login (SPEC v2 rule 6): all marked
 * stops, the optional single route rating, and the completed event. Idempotent
 * by upsert: repeating it never duplicates rows.
 */
export async function saveRouteCompletion(input: {
  routeId: string;
  routeVersion: number;
  stopIds: string[];
  rating?: number;
  wouldRecommend?: boolean;
}): Promise<SaveCompletionResult> {
  const session = await authGuard();
  if (!session.ok) return { ok: false, error: "unauthorized" };

  const parsed = saveCompletionSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid" };

  const supabase = await createSsrClient();
  const { error: stopsError } = await supabase.from("stop_completions").upsert(
    parsed.data.stopIds.map((stopId) => ({
      user_id: session.userId,
      stop_id: stopId,
      completed_at: new Date().toISOString(),
    })),
    { onConflict: "user_id,stop_id", ignoreDuplicates: false },
  );
  if (stopsError) return { ok: false, error: "invalid" };

  const ratingSaved = await saveRating(supabase, session.userId, parsed.data);
  if (!ratingSaved) return { ok: false, error: "invalid" };

  await logRouteEvent({ routeId: parsed.data.routeId, event: "completed" });
  return { ok: true };
}

type ParsedCompletion = ReturnType<typeof saveCompletionSchema.parse>;

async function saveRating(
  supabase: Awaited<ReturnType<typeof createSsrClient>>,
  userId: string,
  data: ParsedCompletion,
): Promise<boolean> {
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

/** Records a product event; anonymous visitors count too (SPEC v2 rule 8). */
export async function logRouteEvent(input: {
  routeId: string;
  event: RouteEventKind;
}): Promise<void> {
  const parsed = eventSchema.safeParse(input);
  if (!parsed.success) return;

  const session = await authGuard();
  const supabase = await createSsrClient();
  await supabase.from("route_events").insert({
    route_id: parsed.data.routeId,
    user_id: session.ok ? session.userId : null,
    event: parsed.data.event,
  });
}
