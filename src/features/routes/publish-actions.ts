"use server";

import { revalidatePath } from "next/cache";
import { authGuard } from "@/shared/lib";
import { createSsrClient } from "@/shared/lib/supabase-server";
import { loadOwnRoute, validatePublication } from "./route-helpers";

export type PublishResult =
  | { ok: true }
  | {
      ok: false;
      error: "unauthorized" | "forbidden" | "not_owned" | "not_valid" | "hidden" | "unexpected";
    };

/** Publishes after validating spec rules; unpublish sets draft. */
export async function setRouteStatus(
  slug: string,
  status: "draft" | "published",
): Promise<PublishResult> {
  const ctx = await prepareStatusChange(slug, status);
  if (typeof ctx === "string") return { ok: false, error: ctx };
  const { supabase, found } = ctx;

  const { data, error } = await supabase
    .from("routes")
    .update({ status, published_at: status === "published" ? new Date().toISOString() : null })
    .eq("id", found.id)
    .select("id");

  if (error || (data ?? []).length === 0) return { ok: false, error: "unexpected" };
  revalidatePath("/cuenta");
  return { ok: true };
}

type Fail = Exclude<PublishResult, { ok: true }>["error"];

async function prepareStatusChange(slug: string, status: "draft" | "published") {
  const session = await authGuard();
  if (!session.ok) return "unauthorized" as const;
  // Only creator/admin publish (SPEC v2 S1).
  if (session.role === "user") return "forbidden" as const;
  const supabase = await createSsrClient();
  const found = await loadOwnRoute(supabase, session.userId, slug);
  if (!found) return "not_owned" as const;
  // An admin hid it: only an admin brings it back (DB trigger enforces it too).
  if (found.status === "hidden" && session.role !== "admin") return "hidden" as const;
  const invalid = status === "published" && !(await validatePublication(supabase, found));
  return invalid ? ("not_valid" as Fail) : { supabase, found };
}

/** Deletes a route the user owns (cascades stops and completions). */
export async function deleteRoute(slug: string): Promise<PublishResult> {
  const session = await authGuard();
  if (!session.ok) return { ok: false, error: "unauthorized" };

  const supabase = await createSsrClient();
  const found = await loadOwnRoute(supabase, session.userId, slug);
  if (!found) return { ok: false, error: "not_owned" };

  const { data, error } = await supabase.from("routes").delete().eq("id", found.id).select("id");
  if (error || (data ?? []).length === 0) return { ok: false, error: "unexpected" };

  revalidatePath("/cuenta");
  return { ok: true };
}
