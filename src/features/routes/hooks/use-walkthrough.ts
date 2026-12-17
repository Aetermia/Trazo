"use client";

import { useEffect, useState } from "react";
import type { RouteStopDetail } from "../types";
import { loadProgress, saveProgress } from "./device-progress";
import { validProgressIds } from "./progress-ids";

export type WalkthroughState =
  | { phase: "walking"; index: number }
  | { phase: "completed" };

export interface Walkthrough {
  state: WalkthroughState;
  marked: Set<string>;
  liked: Set<string>;
  mark: (stopId: string) => void;
  toggleLike: (stopId: string) => void;
  goTo: (index: number) => void;
  allMarked: boolean;
  currentStop: RouteStopDetail | null;
}

interface Progress {
  marked: Set<string>;
  liked: Set<string>;
  state: WalkthroughState;
}

interface WalkthroughArgs {
  routeSlug: string;
  stops: RouteStopDetail[];
  version: number;
  progress: Progress;
  setProgress: (update: (prev: Progress) => Progress) => void;
}

/**
 * Walkthrough state machine (SPEC v2 rule 6): current stop, visited set and
 * likes live on the device; no account is needed until the final save.
 */
export function useWalkthrough(routeSlug: string, stops: RouteStopDetail[], version: number): Walkthrough {
  const [progress, setProgress] = useState<Progress>(() => ({
    marked: new Set<string>(),
    liked: new Set<string>(),
    state: { phase: "walking", index: 0 },
  }));

  useEffect(() => {
    // Intentional setState (via restore): localStorage is unavailable during
    // SSR, so restoring device progress must wait until after hydration (a
    // lazy initializer would produce a hydration mismatch on the check marks).
    restore(setProgress, { routeSlug, stops, version });
  }, [routeSlug, stops, version]);

  const { marked, liked, state } = progress;
  const args: WalkthroughArgs = { routeSlug, stops, version, progress, setProgress };

  return {
    state,
    marked,
    liked,
    ...walkthroughActions(args),
    allMarked: marked.size >= stops.length,
    currentStop: state.phase === "walking" ? stops[state.index] : null,
  };
}

type RestoreArgs = Pick<WalkthroughArgs, "routeSlug" | "stops" | "version">;

/** Restores device progress; an edited route version restarts it. */
function restore(setProgress: WalkthroughArgs["setProgress"], args: RestoreArgs): void {
  const saved = loadProgress(args.routeSlug);
  if (saved.version !== args.version) return;
  setProgress(() => restoredProgress(args.stops, saved));
}

function restoredProgress(stops: RouteStopDetail[], saved: { marked: string[]; liked: string[] }): Progress {
  const stopIds = stops.map((stop) => stop.stopId);
  // Stops may have been reseeded or reordered since the walk started: ids that
  // no longer exist must not count as visited (device-progress follows the
  // slug, not the stop contents).
  const marked = validProgressIds(new Set(saved.marked), stopIds);
  const liked = validProgressIds(new Set(saved.liked), stopIds);
  return { marked, liked, state: stateAfterMarks(stops, marked, 0) };
}

function walkthroughActions(args: WalkthroughArgs): Pick<Walkthrough, "mark" | "toggleLike" | "goTo"> {
  const { routeSlug, version, setProgress } = args;

  function persist(nextMarked: Set<string>, nextLiked: Set<string>): void {
    saveProgress(routeSlug, { version, marked: [...nextMarked], liked: [...nextLiked], legModes: {} });
  }

  return {
    mark: (stopId: string) => markStop(args, stopId, persist),
    toggleLike: (stopId: string) => toggleLike(args, stopId, persist),
    goTo: (index: number) => setProgress((prev) => ({ ...prev, state: { phase: "walking", index } })),
  };
}

function markStop(
  args: WalkthroughArgs,
  stopId: string,
  persist: (marked: Set<string>, liked: Set<string>) => void,
): void {
  const { stops, progress, setProgress } = args;
  const nextMarked = new Set(progress.marked).add(stopId);
  setProgress((prev) => ({
    ...prev,
    marked: nextMarked,
    state:
      prev.state.phase === "walking" && stops[prev.state.index]?.stopId === stopId
        ? stateAfterMarks(stops, nextMarked, prev.state.index + 1)
        : prev.state,
  }));
  persist(nextMarked, progress.liked);
}

function toggleLike(
  args: WalkthroughArgs,
  stopId: string,
  persist: (marked: Set<string>, liked: Set<string>) => void,
): void {
  const { progress, setProgress } = args;
  const nextLiked = new Set(progress.liked);
  if (nextLiked.has(stopId)) nextLiked.delete(stopId);
  else nextLiked.add(stopId);
  setProgress((prev) => ({ ...prev, liked: nextLiked }));
  persist(progress.marked, nextLiked);
}

function stateAfterMarks(
  stops: RouteStopDetail[],
  marked: Set<string>,
  from: number,
): WalkthroughState {
  for (let index = from; index < stops.length; index += 1) {
    if (!marked.has(stops[index].stopId)) return { phase: "walking", index };
  }
  return { phase: "completed" };
}
