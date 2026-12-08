import {
  STAY_MINUTES_MAX,
  STAY_MINUTES_MIN,
  TITLE_MAX_LENGTH,
  TITLE_MIN_LENGTH,
} from "@/shared/config";
import type { RouteStatus } from "@/shared/types";

export interface StopInput {
  stayMinutes: number;
}

export interface PublicationCheckInput {
  title: string;
  stops: StopInput[];
}

export interface PublicationCheckResult {
  ok: boolean;
  errors: PublicationError[];
}

export type PublicationError =
  | { code: "title_too_short" }
  | { code: "title_too_long" }
  | { code: "too_few_stops" }
  | { code: "invalid_stay_minutes"; position: number };

/**
 * Publication rule from SPEC section 2.8: at least 3 stops, title between
 * 5 and 80 characters, every stop with valid minutes.
 */
export function checkPublishability(
  input: PublicationCheckInput,
): PublicationCheckResult {
  const errors: PublicationError[] = [];

  const titleLength = input.title.trim().length;
  if (titleLength < TITLE_MIN_LENGTH) {
    errors.push({ code: "title_too_short" });
  } else if (titleLength > TITLE_MAX_LENGTH) {
    errors.push({ code: "title_too_long" });
  }

  if (input.stops.length < MIN_STOPS_REQUIRED) {
    errors.push({ code: "too_few_stops" });
  }

  for (const [index, stop] of input.stops.entries()) {
    if (
      !Number.isInteger(stop.stayMinutes) ||
      stop.stayMinutes < STAY_MINUTES_MIN ||
      stop.stayMinutes > STAY_MINUTES_MAX
    ) {
      errors.push({ code: "invalid_stay_minutes", position: index + 1 });
    }
  }

  return { ok: errors.length === 0, errors };
}

const MIN_STOPS_REQUIRED = 3;

export type StopStatus = RouteStatus;
