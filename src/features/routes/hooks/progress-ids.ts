/**
 * Progress stored on the device references stop ids from a point in time.
 * Stops can be reseeded or re-ordered, so ids are validated against the
 * current route before the progress is trusted.
 */
export function validProgressIds(stored: Set<string>, currentStopIds: string[]): Set<string> {
  const valid = new Set(currentStopIds);
  return new Set([...stored].filter((id) => valid.has(id)));
}
