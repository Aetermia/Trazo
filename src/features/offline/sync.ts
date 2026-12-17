"use client";

import { createBrowserSupabaseClient } from "@/shared/lib/supabase-browser";
import { classifyFlushError } from "./flush";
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
 * Idempotent: upserts never duplicate. A stop that no longer exists is a
 * permanent failure: the rating (if any) still syncs on its own and the item
 * leaves the queue instead of retrying forever. Temporary failures retry.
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
  if (stopsError) {
    if (classifyFlushError(stopsError.code) === "retry") return "retry";
    return (await saveQueuedRating(supabase, userId, item)) ? "synced" : "retry";
  }

  if (item.rating === undefined) return "synced";
  return (await saveQueuedRating(supabase, userId, item)) ? "synced" : "retry";
}

async function saveQueuedRating(
  supabase: SupabaseClient,
  userId: string,
  item: QueuedRouteCompletion,
): Promise<boolean> {
  if (item.rating === undefined) return true;
  const { error } = await supabase.from("route_ratings").upsert({
    route_id: item.routeId,
    user_id: userId,
    route_version: item.routeVersion,
    rating: item.rating,
    would_recommend: item.wouldRecommend ?? null,
  });
  return !error;
}

export function onOnlineSync(callback: () => void): () => void {
  window.addEventListener("online", callback);
  return () => window.removeEventListener("online", callback);
}
