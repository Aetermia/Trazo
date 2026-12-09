import Link from "next/link";
import { signOut } from "@/features/auth";
import { listMyRoutes } from "@/features/routes";
import { MyRouteRow } from "@/features/routes";
import { Button } from "@/shared/ui";
import { createSsrClient } from "@/shared/lib/supabase-server";
import type { MyRoute } from "./my-routes";

/** Account header plus the owner's route list and logout. */
export async function AccountOverview() {
  const supabase = await createSsrClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const routes = user ? await listMyRoutes(user.id) : [];

  return (
    <main className="mx-auto flex w-full max-w-md flex-col gap-4 px-4 py-8">
      <h1 className="font-display text-2xl font-semibold">Tu cuenta</h1>
      <p className="text-sm text-ink-soft">
        Sesión activa con {user?.email ?? "usuario desconocido"}.
      </p>
      <RouteSection routes={routes} />
      <form action={signOut}>
        <Button type="submit" variant="secondary">
          Cerrar sesión
        </Button>
      </form>
    </main>
  );
}

function RouteSection({ routes }: { routes: MyRoute[] }) {
  return (
    <section className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-lg font-semibold">Tus recorridos</h2>
        <Link href="/crear" className="text-sm text-accent underline underline-offset-2">
          Crear nuevo
        </Link>
      </div>
      {routes.length === 0 ? (
        <p className="rounded-sm border border-line bg-paper-raised p-4 text-sm text-ink-soft">
          Todavía no creaste recorridos.
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {routes.map((route) => (
            <MyRouteRow key={route.slug} route={route} />
          ))}
        </ul>
      )}
    </section>
  );
}
