"use client";

import { createBrowserClient } from "@supabase/ssr";
import { env } from "@/shared/lib/env";
import type { Database } from "@/shared/types";

/** Browser client for interactive components that need the session. */
export function createBrowserSupabaseClient() {
  return createBrowserClient<Database>(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
}
