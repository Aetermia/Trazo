import { RouteCard } from "./route-card";
import type { RouteCardData } from "../types";

interface RouteListProps {
  routes: RouteCardData[];
  emptyTitle: string;
  emptyBody: string;
}

export function RouteList({ routes, emptyTitle, emptyBody }: RouteListProps) {
  if (routes.length === 0) {
    return <EmptyState title={emptyTitle} body={emptyBody} />;
  }
  return (
    <ul className="flex flex-col gap-4">
      {routes.map((route) => (
        <li key={route.routeId}>
          <RouteCard route={route} />
        </li>
      ))}
    </ul>
  );
}

function EmptyState({ title, body }: { title: string; body: string }) {
  return (
    <div className="rounded-sm border border-dashed border-line-strong bg-paper-raised p-6 text-center">
      <p className="font-display text-lg">{title}</p>
      <p className="mt-2 text-sm text-ink-soft">{body}</p>
    </div>
  );
}
