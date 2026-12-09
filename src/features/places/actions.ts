"use server";

import { z } from "zod";
import { authGuard } from "@/shared/lib";
import { createSsrClient } from "@/shared/lib/supabase-server";

const reportSchema = z.object({
  placeId: z.string().uuid(),
  reason: z.enum(["closed", "moved", "wrong_info", "other"]),
  comment: z.string().max(500).optional(),
});

export type ReportResult =
  | { ok: true }
  | { ok: false; error: "unauthorized" | "invalid" };

/** Reports a place (closed / moved / wrong info / other). SPEC section 2.10. */
export async function reportPlace(input: {
  placeId: string;
  reason: string;
  comment?: string;
}): Promise<ReportResult> {
  const session = await authGuard();
  if (!session.ok) return { ok: false, error: "unauthorized" };

  const parsed = reportSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid" };

  const supabase = await createSsrClient();
  const { error } = await supabase.from("place_reports").insert({
    place_id: parsed.data.placeId,
    user_id: session.userId,
    reason: parsed.data.reason,
    comment: parsed.data.comment ?? null,
  });

  if (error) return { ok: false, error: "invalid" };
  return { ok: true };
}
