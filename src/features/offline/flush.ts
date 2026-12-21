/**
 * Classification of a failed queue flush: "drop" means the data can never
 * sync as-is (a stop the completion references no longer exists), "retry"
 * means a temporary failure and the item stays queued.
 */
export type FlushDecision = "drop" | "retry";

export function classifyFlushError(errorCode: string | undefined): FlushDecision {
  // 23503 = foreign_key_violation in PostgreSQL.
  return errorCode === "23503" ? "drop" : "retry";
}

/**
 * A rating the database refuses by policy (42501: route not completed, own
 * route) never becomes valid by retrying: the flush runs only with a live
 * session, so this is not an expired login.
 */
export function classifyRatingError(errorCode: string | undefined): FlushDecision {
  return errorCode === "42501" || errorCode === "23503" ? "drop" : "retry";
}
