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
