import { z } from "zod";
import { STAY_MINUTES_MAX, STAY_MINUTES_MIN, TITLE_MAX_LENGTH, TITLE_MIN_LENGTH } from "@/shared/config";

/** Editor payload. Title limits match the DB check so errors are explicit. */
export const routeInputSchema = z.object({
  slug: z
    .string()
    .trim()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "slug"),
  title: z.string().trim().min(TITLE_MIN_LENGTH).max(TITLE_MAX_LENGTH),
  description: z.string().trim().max(1500).optional(),
  citySlug: z.string().trim().min(1).optional(),
  // Author-confirmed route mode (SPEC v2 S6: suggestion, author decides).
  mode: z.enum(["walk", "drive", "mixed"]).optional(),
  stops: z
    .array(
      z.object({
        // guid, not uuid: seeded places use zero-prefixed ids that strict
        // uuid (RFC version nibble) would reject.
        placeId: z.string().guid(),
        position: z.number().int().positive(),
        stayMinutes: z.number().int().min(STAY_MINUTES_MIN).max(STAY_MINUTES_MAX),
        note: z.string().max(1000).optional(),
        // How the leg INTO this stop is done (S4); walk for the first stop.
        legMode: z.enum(["walk", "drive"]).optional(),
      }),
    )
    .max(50),
});

export type RouteInput = z.infer<typeof routeInputSchema>;
