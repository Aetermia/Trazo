import { createClient } from "@supabase/supabase-js";
import { env } from "@/shared/lib/env";
import type { Database } from "@/shared/types";

/** Anonymous read client for public pages: no cookies, cache-friendly. */
export function createPublicSupabaseClient() {
  return createClient<Database>(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}
