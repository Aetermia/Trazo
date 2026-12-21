"use client";

import { createBrowserSupabaseClient } from "@/shared/lib/supabase-browser";
import { classifyFlushError, classifyRatingError } from "./flush";
import { idb } from "./idb";
import type { QueuedRouteCompletion } from "./idb";

/**
 * Flushes offline-completion queue to Supabase when the network returns
 * (SPEC section 8). The session user is the owner: RLS validates writes
 * server-side, so this only succeeds while signed in.
 */
export async function flushCompletionsQueue(): Promise<number> {
  const queue = await idb.listQueue();
  if (queue.length === 0) return 0;

  const supabase = createBrowserSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return 0;

  let synced = 0;
  for (const item of queue) {
    const outcome = await flushItem(supabase, user.id, item);
    if (outcome === "retry") continue;
    await idb.removeQueued(item.key);
    synced++;
  }
  return synced;
}

type SupabaseClient = Awaited<ReturnType<typeof import("@/shared/lib/supabase-browser").createBrowserSupabaseClient>>;

/**
 * Idempotent: upserts never duplicate. Permanent failures (a stop that no
 * longer exists, a rating the rules refuse) leave the queue instead of
 * retrying forever; temporary failures retry.
 */
async function flushItem(
  supabase: SupabaseClient,
  userId: string,
  item: QueuedRouteCompletion,
): Promise<"synced" | "retry"> {
  const { error: stopsError } = await supabase.from("stop_completions").upsert(
    item.stopIds.map((stopId) => ({
      user_id: userId,
      stop_id: stopId,
    })),
    { onConflict: "user_id,stop_id" },
  );
  // A stop that no longer exists: nothing of this walk can sync, drop it.
  if (stopsError) return classifyFlushError(stopsError.code) === "retry" ? "retry" : "synced";
  return saveQueuedRating(supabase, userId, item);
}

async function saveQueuedRating(
  supabase: SupabaseClient,
  userId: string,
  item: QueuedRouteCompletion,
): Promise<"synced" | "retry"> {
  if (item.rating === undefined) return "synced";
  const { error } = await supabase.from("route_ratings").upsert({
    route_id: item.routeId,
    user_id: userId,
    route_version: item.routeVersion,
    rating: item.rating,
    would_recommend: item.wouldRecommend ?? null,
  });
  if (!error) return "synced";
  return classifyRatingError(error.code) === "drop" ? "synced" : "retry";
}

export function onOnlineSync(callback: () => void): () => void {
  window.addEventListener("online", callback);
  return () => window.removeEventListener("online", callback);
}
