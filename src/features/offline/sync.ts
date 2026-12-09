"use client";

import { createBrowserSupabaseClient } from "@/shared/lib/supabase-browser";
import { idb } from "./idb";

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
    const { error } = await supabase.from("stop_completions").upsert(
      {
        user_id: user.id,
        stop_id: item.stopId,
        rating: item.rating,
      },
      { onConflict: "user_id,stop_id" },
    );
    if (error) continue;
    await idb.removeQueued(item.key);
    synced++;
  }
  return synced;
}

export function onOnlineSync(callback: () => void): () => void {
  window.addEventListener("online", callback);
  return () => window.removeEventListener("online", callback);
}
