"use server";

import { revalidatePath } from "next/cache";
import { authGuard } from "@/shared/lib";
import { createSsrClient } from "@/shared/lib/supabase-server";
import { loadOwnRoute, validatePublication } from "./route-helpers";

export type PublishResult =
  | { ok: true }
  | { ok: false; error: "unauthorized" | "forbidden" | "not_owned" | "not_valid" | "unexpected" };

/** Publishes after validating spec rules; unpublish sets draft. */
export async function setRouteStatus(
  slug: string,
  status: "draft" | "published",
): Promise<PublishResult> {
  const session = await authGuard();
  if (!session.ok) return { ok: false, error: "unauthorized" };
  // Only creator/admin publish (SPEC v2 S1).
  if (session.role === "user") return { ok: false, error: "forbidden" };

  const supabase = await createSsrClient();
  const found = await loadOwnRoute(supabase, session.userId, slug);
  if (!found) return { ok: false, error: "not_owned" };

  if (status === "published" && !(await validatePublication(supabase, found))) {
    return { ok: false, error: "not_valid" };
  }

  const { error } = await supabase
    .from("routes")
    .update({ status, published_at: status === "published" ? new Date().toISOString() : null })
    .eq("id", found.id);

  if (error) return { ok: false, error: "unexpected" };
  revalidatePath("/cuenta");
  return { ok: true };
}

/** Deletes a route the user owns (cascades stops and completions). */
export async function deleteRoute(slug: string): Promise<PublishResult> {
  const session = await authGuard();
  if (!session.ok) return { ok: false, error: "unauthorized" };

  const supabase = await createSsrClient();
  const found = await loadOwnRoute(supabase, session.userId, slug);
  if (!found) return { ok: false, error: "not_owned" };

  const { error } = await supabase.from("routes").delete().eq("id", found.id);
  if (error) return { ok: false, error: "unexpected" };

  revalidatePath("/cuenta");
  return { ok: true };
}
