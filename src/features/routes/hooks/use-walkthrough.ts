"use client";

import { useState } from "react";
import type { RouteStopDetail } from "../types";

export type WalkthroughState =
  | { phase: "walking"; index: number }
  | { phase: "completed" };

export interface Walkthrough {
  state: WalkthroughState;
  marked: Set<string>;
  mark: (stopId: string) => void;
  goTo: (index: number) => void;
  allMarked: boolean;
  currentStop: RouteStopDetail | null;
}

/**
 * Walkthrough state machine (SPEC sections 2.7 and 2.11): current stop,
 * visited set, and the completed phase when every stop was marked.
 */
export function useWalkthrough(
  stops: RouteStopDetail[],
  markedStopIds: string[],
): Walkthrough {
  const [state, setState] = useState<WalkthroughState>({
    phase: "walking",
    index: firstUnmarked(stops, markedStopIds),
  });
  const [marked, setMarked] = useState<Set<string>>(new Set(markedStopIds));

  function mark(stopId: string): void {
    const nextMarked = new Set(marked).add(stopId);
    setMarked(nextMarked);

    if (state.phase !== "walking" || stops[state.index]?.stopId !== stopId) return;
    setState(nextStateAfterMark(stops, nextMarked, state.index));
  }

  return {
    state,
    marked,
    mark,
    goTo: (index: number) => setState({ phase: "walking", index }),
    allMarked: marked.size >= stops.length,
    currentStop: state.phase === "walking" ? stops[state.index] : null,
  };
}



function nextStateAfterMark(
  stops: RouteStopDetail[],
  nextMarked: Set<string>,
  currentIndex: number,
): WalkthroughState {
  const next = firstUnmarked(stops, [...nextMarked], currentIndex + 1);
  return next >= stops.length ? { phase: "completed" } : { phase: "walking", index: next };
}

function firstUnmarked(stops: RouteStopDetail[], markedIds: string[], from = 0): number {
  const marked = new Set(markedIds);
  for (let index = from; index < stops.length; index += 1) {
    if (!marked.has(stops[index].stopId)) return index;
  }
  return stops.length;
}
