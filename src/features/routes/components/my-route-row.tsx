"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button, Tag } from "@/shared/ui";
import { deleteRoute, setRouteStatus } from "../publish-actions";
import type { MyRoute } from "../my-routes";

const STATUS_LABELS: Record<MyRoute["status"], string> = {
  draft: "Borrador",
  published: "Publicado",
  hidden: "Oculto por el equipo",
};

/** Row of the owner's route list with publish / unpublish / delete. */
export function MyRouteRow({ route, canPublish }: { route: MyRoute; canPublish: boolean }) {
  return (
    <li className="flex flex-col gap-2 rounded-sm bg-paper-raised p-4 shadow-soft">
      <RouteRowHead route={route} />
      <RouteRowStats route={route} />
      <RowActions route={route} canPublish={canPublish} />
    </li>
  );
}

function RouteRowHead({ route }: { route: MyRoute }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <a href={`/${route.citySlug}/${route.slug}`} className="font-medium underline-offset-2 hover:underline">
        {route.title}
      </a>
      <Tag tone={route.status === "published" ? "accent" : "neutral"}>{STATUS_LABELS[route.status]}</Tag>
    </div>
  );
}

function RouteRowStats({ route }: { route: MyRoute }) {
  const avg = route.ratingAvg != null ? ` (${route.ratingAvg.toFixed(1)})` : "";
  return (
    <p className="tnum text-xs text-ink-soft">
      {route.stopsCount} paradas · {route.ratingCount} valoraciones{avg} ·{" "}
      {route.completionsCount} completado(s)
    </p>
  );
}

function RowActions({ route, canPublish }: { route: MyRoute; canPublish: boolean }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);

  const run = (resultPromise: Promise<{ ok: boolean; error?: string }>) =>
    startTransition(async () => {
      const outcome = await resultPromise;
      setMessage(outcome.ok ? null : actionMessage(outcome.error));
      router.refresh();
    });

  return (
    <div className="flex flex-col gap-1">
      <div className="flex flex-wrap gap-2">
        <EditarLink slug={route.slug} />
        {canPublish && route.status !== "hidden" ? <PublishButton route={route} pending={pending} run={run} /> : null}
        <Button variant="secondary" disabled={pending} onClick={() => run(deleteRoute(route.slug))}>
          Eliminar
        </Button>
      </div>
      {message ? <p role="status" className="text-xs text-accent">{message}</p> : null}
    </div>
  );
}

function PublishButton({
  route,
  pending,
  run,
}: {
  route: MyRoute;
  pending: boolean;
  run: (result: Promise<{ ok: boolean; error?: string }>) => void;
}) {
  const target = route.status === "draft" ? "published" : "draft";
  const label = route.status === "draft" ? "Publicar" : "Despublicar";
  return (
    <Button variant="secondary" disabled={pending} onClick={() => run(setRouteStatus(route.slug, target))}>
      {label}
    </Button>
  );
}

function EditarLink({ slug }: { slug: string }) {
  return (
    <a href={`/crear/${slug}`} className="flex min-h-11 items-center rounded-full border border-line-strong px-4 text-sm font-medium hover:border-accent">
      Editar
    </a>
  );
}

function actionMessage(error: string | undefined): string {
  if (error === "not_valid") return "Para publicar: título de 5+ letras y al menos 3 paradas.";
  if (error === "forbidden") return "Solo las cuentas creadoras pueden publicar.";
  if (error === "not_owned") return "Ese recorrido no es tuyo para administrar.";
  if (error === "unauthorized") return "Tu sesión venció: volvé a ingresar.";
  if (error === "hidden") return "El equipo ocultó este recorrido: escribinos para revisarlo.";
  return "No se pudo completar la acción.";
}
