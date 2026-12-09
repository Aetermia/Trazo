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
          <a
            href={`/${route.citySlug}/${route.slug}`}
            className="block rounded-sm border border-line bg-paper-raised p-4 transition-colors hover:border-line-strong"
          >
            <h3 className="font-display text-lg leading-snug font-semibold">{route.title}</h3>
            <p className="tnum mt-2 text-sm text-ink-soft">
              {route.stopsCount} paradas · {route.ratingCount < 5 ? "Nuevo" : "Puntuado"}
            </p>
          </a>
        </li>
      ))}
    </ul>
  );
}

function EmptyState({ title, body }: { title: string; body: string }) {
  return (
    <div className="rounded-sm border border-line bg-paper-raised p-6 text-center">
      <p className="font-display text-lg">{title}</p>
      <p className="mt-2 text-sm text-ink-soft">{body}</p>
    </div>
  );
}
