import { createSsrClient } from "@/shared/lib/supabase-server";
import { signOut } from "@/features/auth";
import { Button } from "@/shared/ui";

export const metadata = { title: "Tu cuenta" };

export default async function AccountPage() {
  const supabase = await createSsrClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <main className="mx-auto w-full max-w-md px-4 py-8">
      <h1 className="font-display text-2xl font-semibold">Tu cuenta</h1>
      <p className="mt-1 mb-4 text-sm text-ink-soft">
        Sesión activa con {user?.email ?? "usuario desconocido"}.
      </p>
      <form action={signOut}>
        <Button type="submit" variant="secondary">
          Cerrar sesión
        </Button>
      </form>
    </main>
  );
}
