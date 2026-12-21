import Link from "next/link";
import { signOut } from "@/features/auth";
import { listMyRoutes } from "@/features/routes";
import { MyRouteRow } from "@/features/routes";
import { Button } from "@/shared/ui";
import { createSsrClient } from "@/shared/lib/supabase-server";
import type { MyRoute } from "./my-routes";

type Role = "user" | "creator" | "admin";

const roleLabels: Record<Role, string> = {
  user: "usuaria/usuario",
  creator: "creador/a",
  admin: "admin",
};

/** Account header plus the owner's route list and logout. */
export async function AccountOverview() {
  const supabase = await createSsrClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const routes = user ? await listMyRoutes(user.id) : [];
  const role = await currentRole(supabase, user?.id);

  return (
    <main className="mx-auto flex w-full max-w-md flex-col gap-4 px-5 py-10">
      <h1 className="font-display text-3xl font-semibold">Tu cuenta</h1>
      <p className="text-sm text-ink-soft">
        Sesión activa con {user?.email ?? "usuario desconocido"} · rol {roleLabels[role]}.
      </p>
      {role === "admin" ? <AdminLink /> : null}
      <Link href="/" className="rounded-sm bg-paper-raised p-4 text-sm shadow-soft hover:text-accent">
        Explorar recorridos →
      </Link>
      <RouteSection routes={routes} canPublish={role !== "user"} />
      <form action={signOut}>
        <Button type="submit" variant="secondary">
          Cerrar sesión
        </Button>
      </form>
    </main>
  );
}

async function currentRole(supabase: Awaited<ReturnType<typeof createSsrClient>>, userId?: string): Promise<Role> {
  if (!userId) return "user";
  const { data } = await supabase.from("profiles").select("role").eq("id", userId).maybeSingle();
  return (data?.role as Role) ?? "user";
}

function AdminLink() {
  return (
    <Link href="/admin" className="rounded-sm bg-paper-raised p-4 text-sm shadow-soft hover:text-accent">
      Panel de administración →
    </Link>
  );
}

function RouteSection({ routes, canPublish }: { routes: MyRoute[]; canPublish: boolean }) {
  return (
    <section className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-lg font-semibold">Tus recorridos</h2>
        {canPublish ? (
          <Link href="/crear" className="rounded-full bg-accent px-4 py-2 text-sm font-medium text-accent-ink">
            + Crear nuevo
          </Link>
        ) : null}
      </div>
      {routes.length === 0 ? (
        <p className="rounded-sm border border-line bg-paper-raised p-4 text-sm text-ink-soft">
          {canPublish ? "Todavía no creaste recorridos." : "Por ahora los recorridos los arma el equipo junto a creadores invitados."}
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {routes.map((route) => (
            <MyRouteRow key={route.slug} route={route} canPublish={canPublish} />
          ))}
        </ul>
      )}
      {canPublish ? null : (
        <p className="text-xs text-ink-faint">
          Para publicar necesitás rol de creador/a: te lo asigna el equipo desde el panel admin.
        </p>
      )}
    </section>
  );
}
