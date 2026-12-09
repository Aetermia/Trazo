import type { createSsrClient } from "@/shared/lib/supabase-server";
import { checkPublishability } from "./domain";

type SupabaseServer = Awaited<ReturnType<typeof createSsrClient>>;

export interface OwnedRoute {
  id: string;
  title: string | null;
}

/** Loads the user's route by slug; refuses on ambiguous results. */
export async function loadOwnRoute(
  supabase: SupabaseServer,
  _userId: string,
  slug: string,
): Promise<OwnedRoute | null> {
  const { data } = await supabase
    .from("routes")
    .select("id, title")
    .eq("slug", slug)
    .limit(2);
  const row = (data ?? [])[0];
  if (!row || (data ?? []).length > 1) return null;
  return row as OwnedRoute;
}

/** Publication gate: SPEC section 2.8 rules against the stored stops. */
export async function validatePublication(
  supabase: SupabaseServer,
  route: OwnedRoute,
): Promise<boolean> {
  const { data } = await supabase
    .from("route_stops")
    .select("stay_minutes")
    .eq("route_id", route.id);
  const stops = (data ?? []).map((row) => ({ stayMinutes: row.stay_minutes as number }));
  return checkPublishability({ title: route.title ?? "", stops }).ok;
}
