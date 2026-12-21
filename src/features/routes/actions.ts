"use server";

import { revalidatePath } from "next/cache";
import { authGuard } from "@/shared/lib";
import { createSsrClient } from "@/shared/lib/supabase-server";
import { checkPublishability } from "./domain";
import { routeInputSchema, type RouteInput } from "./route-input";
import { travelMinutesOf } from "./save-helpers";

type SupabaseServer = Awaited<ReturnType<typeof createSsrClient>>;
type ExistingRoute = { id: string; author_id: string; status: string; version: number; city_id: string };
type SaveError = "unauthorized" | "forbidden" | "invalid" | "slug_taken" | "unexpected" | "published_invalid";

export type SaveRouteResult = { ok: true; slug: string } | { ok: false; error: SaveError };

interface SaveContext {
  supabase: SupabaseServer;
  userId: string;
  input: RouteInput;
  existing: ExistingRoute | null;
}

/** Creates or updates a route; a published one must stay publishable. */
export async function saveDraftRoute(input: RouteInput): Promise<SaveRouteResult> {
  const ctx = await prepareSave(input);
  if (typeof ctx === "string") return { ok: false, error: ctx };

  const routeId = await upsertRoute(ctx);
  if (routeId === "slug_taken" || routeId === "unexpected") return { ok: false, error: routeId };

  const stopsOk = await replaceStops(ctx.supabase, routeId, ctx.input.stops);
  if (!stopsOk) return { ok: false, error: "unexpected" };

  revalidatePath("/cuenta");
  return { ok: true, slug: ctx.input.slug };
}

/** Session, role, payload and ownership checks before any write. */
async function prepareSave(input: RouteInput): Promise<SaveContext | SaveError> {
  const session = await authGuard();
  if (!session.ok) return "unauthorized";
  if (session.role === "user") return "forbidden";
  const parsed = routeInputSchema.safeParse(input);
  if (!parsed.success) return "invalid";

  const supabase = await createSsrClient();
  const existing = await findExisting(supabase, parsed.data.slug);
  if (existing === "unexpected") return "unexpected";
  return checkExisting({ supabase, userId: session.userId, input: parsed.data, existing });
}

function checkExisting(ctx: SaveContext): SaveContext | SaveError {
  if (!ctx.existing) return ctx;
  if (ctx.existing.author_id !== ctx.userId) return "slug_taken";
  const publishable = checkPublishability({ title: ctx.input.title, stops: ctx.input.stops }).ok;
  if (ctx.existing.status === "published" && !publishable) return "published_invalid";
  return ctx;
}

async function findExisting(supabase: SupabaseServer, slug: string): Promise<ExistingRoute | null | "unexpected"> {
  const { data, error } = await supabase
    .from("routes")
    .select("id, author_id, status, version, city_id")
    .eq("slug", slug)
    .limit(1)
    .maybeSingle();
  if (error) return "unexpected";
  return data;
}

function routeValues(ctx: SaveContext, cityId: string) {
  const { input, existing, userId } = ctx;
  return {
    city_id: cityId,
    author_id: userId,
    slug: input.slug,
    title: input.title,
    description: input.description ?? null,
    mode: input.mode ?? "walk",
    // Editing a published route creates a new version (SPEC v2 S5).
    ...(existing?.status === "published" ? { version: existing.version + 1 } : {}),
  };
}

async function upsertRoute(ctx: SaveContext): Promise<string | "slug_taken" | "unexpected"> {
  const { supabase, existing } = ctx;
  const cityId = existing?.city_id ?? (await cityIdFor(supabase, ctx.input.citySlug));
  if (!cityId) return "unexpected";
  const values = routeValues(ctx, cityId);
  if (existing) {
    const { error } = await supabase.from("routes").update(values).eq("id", existing.id);
    return error ? "unexpected" : existing.id;
  }
  const { data, error } = await supabase.from("routes").insert({ ...values, status: "draft" }).select("id").single();
  // Another author's draft with this slug is invisible to us (RLS): the unique
  // index is what tells us the slug is taken.
  if (error) return error.code === "23505" ? "slug_taken" : "unexpected";
  return data.id;
}

async function cityIdFor(supabase: SupabaseServer, citySlug: string | undefined): Promise<string | null> {
  let query = supabase.from("cities").select("id").order("name").limit(1);
  if (citySlug) query = query.eq("slug", citySlug);
  const { data } = await query;
  return data?.[0]?.id ?? null;
}

/** One transaction (RPC): keeps the stops that stay and their completions. */
async function replaceStops(supabase: SupabaseServer, routeId: string, stops: RouteInput["stops"]): Promise<boolean> {
  const travel = await travelMinutesOf(supabase, stops);
  const { error } = await supabase.rpc("replace_route_stops", {
    target_route_id: routeId,
    new_stops: stops.map((stop) => ({
      place_id: stop.placeId,
      position: stop.position,
      stay_minutes: stop.stayMinutes,
      note: stop.note ?? "",
      leg_mode: stop.legMode ?? "walk",
    })),
    travel_minutes: travel,
  });
  return !error;
}
