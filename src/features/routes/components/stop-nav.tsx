import type { RouteDetail } from "../types";
import type { useWalkthrough } from "../hooks/use-walkthrough";

type Walk = ReturnType<typeof useWalkthrough>;

interface StopNavProps {
  route: RouteDetail;
  walk: Walk;
}

/** Prev/next navigation between stops with position indicator. */
export function StopNav({ route, walk }: StopNavProps) {
  if (walk.state.phase !== "walking") return null;
  const index = walk.state.index;
  const isFirst = index === 0;
  const isLast = index === route.stops.length - 1;

  return (
    <div className="mt-3 flex items-center justify-between">
      <button
        type="button"
        onClick={() => walk.goTo(index - 1)}
        disabled={isFirst}
        className="min-h-11 rounded-full px-4 text-sm text-ink-soft hover:bg-paper-sunken disabled:opacity-40"
      >
        ← Anterior
      </button>
      <span className="tnum text-xs text-ink-faint">
        {index + 1} de {route.stops.length}
      </span>
      <button
        type="button"
        onClick={() => walk.goTo(index + 1)}
        disabled={isLast}
        className="min-h-11 rounded-full px-4 text-sm text-ink-soft hover:bg-paper-sunken disabled:opacity-40"
      >
        Siguiente →
      </button>
    </div>
  );
}
