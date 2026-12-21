import type { createSsrClient } from "@/shared/lib/supabase-server";
import { checkPublishability } from "./domain";

type SupabaseServer = Awaited<ReturnType<typeof createSsrClient>>;

export interface OwnedRoute {
  id: string;
  title: string | null;
  status: string;
}

/** The signed-in author's own route by slug (others' public routes don't count). */
export async function loadOwnRoute(
  supabase: SupabaseServer,
  userId: string,
  slug: string,
): Promise<OwnedRoute | null> {
  const { data } = await supabase
    .from("routes")
    .select("id, title, status")
    .eq("slug", slug)
    .eq("author_id", userId)
    .limit(2);
  const rows = data ?? [];
  if (rows.length !== 1) return null;
  return rows[0] as OwnedRoute;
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
