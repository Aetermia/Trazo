"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { authGuard } from "@/shared/lib";
import { createSsrClient } from "@/shared/lib/supabase-server";

type AdminFail = "unauthorized" | "forbidden" | "unexpected";

type SupabaseServer = Awaited<ReturnType<typeof createSsrClient>>;

/** Any admin write starts from an authenticated admin session (S1). */
async function requireAdmin(): Promise<{ supabase: SupabaseServer } | AdminFail> {
  const session = await authGuard();
  if (!session.ok) return "unauthorized";
  if (session.role !== "admin") return "forbidden";
  return { supabase: await createSsrClient() };
}

function toResult(fail: AdminFail | null): { ok: true } | { ok: false; error: AdminFail } {
  return fail ? { ok: false, error: fail } : { ok: true };
}

/** Admin hides or restores a route: published ↔ hidden (S1). */
export async function adminSetRouteStatus(slug: string, status: "published" | "hidden" | "draft") {
  const ctx = await requireAdmin();
  if (typeof ctx === "string") return toResult(ctx);

  const { error } = await ctx.supabase
    .from("routes")
    .update({ status, published_at: status === "published" ? new Date().toISOString() : null })
    .eq("slug", slug);

  if (error) return toResult("unexpected");
  revalidatePath("/admin");
  return toResult(null);
}

/** Resolving a report removes it from the queue (S8). */
export async function adminResolveReport(reportId: string) {
  const ctx = await requireAdmin();
  if (typeof ctx === "string") return toResult(ctx);

  const parsed = z.string().uuid().safeParse(reportId);
  if (!parsed.success) return toResult("unexpected");

  const { error } = await ctx.supabase.from("place_reports").delete().eq("id", parsed.data);
  if (error) return toResult("unexpected");
  revalidatePath("/admin");
  return toResult(null);
}

const roleSchema = z.enum(["user", "creator", "admin"]);

/** Assigns creator/admin roles via the definer function (S1). */
export async function adminSetUserRole(userId: string, role: string) {
  const ctx = await requireAdmin();
  if (typeof ctx === "string") return toResult(ctx);

  const id = z.string().uuid().safeParse(userId);
  const parsedRole = roleSchema.safeParse(role);
  if (!id.success || !parsedRole.success) return toResult("unexpected");

  const { error } = await ctx.supabase.rpc("set_user_role", {
    target_user_id: id.data,
    new_role: parsedRole.data,
  });
  if (error) return toResult("unexpected");
  revalidatePath("/admin");
  return toResult(null);
}
