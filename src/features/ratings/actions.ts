"use server";

import { z } from "zod";
import { authGuard } from "@/shared/lib";
import { createSsrClient } from "@/shared/lib/supabase-server";

const completeStopSchema = z.object({
  stopId: z.string().uuid(),
  rating: z.coerce.number().int().min(1).max(5).optional(),
});

export type CompleteStopResult =
  | { ok: true }
  | { ok: false; error: "unauthorized" | "invalid" };

/** Marks a stop as visited and optionally rates it 1-5 (SPEC section 2.6). */
export async function completeStop(input: {
  stopId: string;
  rating?: number;
}): Promise<CompleteStopResult> {
  const session = await authGuard();
  if (!session.ok) return { ok: false, error: "unauthorized" };

  const parsed = completeStopSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid" };

  const supabase = await createSsrClient();
  const { error } = await supabase.from("stop_completions").upsert(
    {
      user_id: session.userId,
      stop_id: parsed.data.stopId,
      rating: parsed.data.rating ?? null,
      completed_at: new Date().toISOString(),
    },
    { onConflict: "user_id,stop_id" },
  );

  if (error) return { ok: false, error: "invalid" };
  return { ok: true };
}
