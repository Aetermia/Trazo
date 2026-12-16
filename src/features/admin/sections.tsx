"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Button, Tag } from "@/shared/ui";
import { adminResolveReport, adminSetRouteStatus, adminSetUserRole } from "./actions";
import type { AdminProfileRow, AdminReportRow, AdminRouteRow } from "./queries";

const statusLabels: Record<AdminRouteRow["status"], string> = {
  draft: "Borrador",
  published: "Publicado",
  hidden: "Oculto",
};

const roleLabels: Record<AdminProfileRow["role"], string> = {
  user: "usuaria/usuario",
  creator: "creador/a",
  admin: "admin",
};

const reasonLabels: Record<string, string> = {
  closed: "Cerrado",
  moved: "Ya no está ahí",
  wrong_info: "Info errónea",
  other: "Otro",
};

/** Admin console: hide/restore routes, report queue, role assignment (S1, S8). */
export function AdminSections({
  routes,
  reports,
  profiles,
  currentUserId,
}: {
  routes: AdminRouteRow[];
  reports: AdminReportRow[];
  profiles: AdminProfileRow[];
  currentUserId: string;
}) {
  return (
    <>
      <RoutesSection routes={routes} />
      <ReportsSection reports={reports} />
      <ProfilesSection profiles={profiles} currentUserId={currentUserId} />
    </>
  );
}

function RoutesSection({ routes }: { routes: AdminRouteRow[] }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="font-display text-lg font-semibold">Recorridos</h2>
      <ul className="flex flex-col gap-2">
        {routes.map((route) => (
          <RouteRow key={route.slug} route={route} />
        ))}
      </ul>
    </section>
  );
}

function RouteRow({ route }: { route: AdminRouteRow }) {
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  const toggle = () => {
    const next = route.status === "published" ? "hidden" : "published";
    startTransition(async () => {
      await adminSetRouteStatus(route.slug, next);
      router.refresh();
    });
  };

  return (
    <li className="flex items-center justify-between gap-3 rounded-sm border border-line bg-paper-raised p-3">
      <div>
        <p className="font-medium">{route.title}</p>
        <p className="tnum text-xs text-ink-soft">
          {statusLabels[route.status]} · v{route.version} · {route.authorEmail ?? "sin autor"}
        </p>
      </div>
      {route.status === "draft" ? (
        <Tag>Borrador</Tag>
      ) : (
        <Button variant="secondary" disabled={pending} onClick={toggle}>
          {route.status === "published" ? "Ocultar" : "Restaurar"}
        </Button>
      )}
    </li>
  );
}

function ReportsSection({ reports }: { reports: AdminReportRow[] }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="font-display text-lg font-semibold">Reportes abiertos</h2>
      {reports.length === 0 ? (
        <p className="rounded-sm border border-line bg-paper-raised p-3 text-sm text-ink-soft">
          No hay reportes pendientes.
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {reports.map((report) => (
            <ReportRow key={report.id} report={report} />
          ))}
        </ul>
      )}
    </section>
  );
}

function ReportRow({ report }: { report: AdminReportRow }) {
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  const resolve = () =>
    startTransition(async () => {
      await adminResolveReport(report.id);
      router.refresh();
    });

  return (
    <li className="flex items-center justify-between gap-3 rounded-sm border border-line bg-paper-raised p-3">
      <div>
        <p className="text-sm">
          <strong>{report.placeName}</strong> — {reasonLabels[report.reason] ?? report.reason}
        </p>
        {report.comment ? <p className="text-xs text-ink-soft">{report.comment}</p> : null}
      </div>
      <Button variant="secondary" disabled={pending} onClick={resolve}>
        Resolver
      </Button>
    </li>
  );
}

function ProfilesSection({
  profiles,
  currentUserId,
}: {
  profiles: AdminProfileRow[];
  currentUserId: string;
}) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="font-display text-lg font-semibold">Roles</h2>
      <ul className="flex flex-col gap-2">
        {profiles.map((profile) => (
          <ProfileRow key={profile.id} profile={profile} disabled={profile.id === currentUserId} />
        ))}
      </ul>
    </section>
  );
}

function ProfileRow({ profile, disabled }: { profile: AdminProfileRow; disabled: boolean }) {
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  const setRole = (role: string) =>
    startTransition(async () => {
      await adminSetUserRole(profile.id, role);
      router.refresh();
    });

  return (
    <li className="flex items-center justify-between gap-3 rounded-sm border border-line bg-paper-raised p-3">
      <div>
        <p className="text-sm">{profile.email ?? profile.id}</p>
        <p className="text-xs text-accent">{roleLabels[profile.role]}</p>
      </div>
      <div className="flex gap-1">
        <RoleButton label="Hacer creador/a" disabled={disabled || pending} onClick={() => setRole("creator")} />
        <RoleButton label="Quitar rol" disabled={disabled || pending} onClick={() => setRole("user")} />
      </div>
    </li>
  );
}

function RoleButton({ label, disabled, onClick }: { label: string; disabled: boolean; onClick: () => void }) {
  return (
    <Button variant="ghost" disabled={disabled} onClick={onClick}>
      {label}
    </Button>
  );
}
