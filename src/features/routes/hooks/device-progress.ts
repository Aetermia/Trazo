import type { LegMode } from "@/shared/types";

/**
 * Walkthrough progress stored on the device (SPEC v2 rule 6): no account
 * needed to mark stops. Keyed by route slug; survives reloads and airplane
 * mode. The route version keeps stale marks from an old edit recognizable.
 */
export interface DeviceProgress {
  version: number;
  marked: string[];
  liked: string[];
  legModes: Record<string, LegMode>;
}

const PREFIX = "trazo:progress:";

function keyOf(slug: string): string {
  return `${PREFIX}${slug}`;
}

export function loadProgress(slug: string): DeviceProgress {
  const empty: DeviceProgress = { version: 0, marked: [], liked: [], legModes: {} };
  if (typeof window === "undefined") return empty;
  const raw = window.localStorage.getItem(keyOf(slug));
  if (!raw) return empty;
  try {
    return { ...empty, ...(JSON.parse(raw) as Partial<DeviceProgress>) };
  } catch {
    return empty;
  }
}

export function saveProgress(slug: string, progress: DeviceProgress): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(keyOf(slug), JSON.stringify(progress));
}

export function clearProgress(slug: string): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(keyOf(slug));
}
