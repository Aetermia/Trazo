import { env } from "@/shared/lib/env";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-2 px-4 py-8">
      <h1 className="font-display text-3xl font-semibold">Trazo</h1>
      <p className="text-ink-soft">
        Recorridos urbanos curados. Configurá tus variables de entorno y cargá
        la base para ver el listado real de Tandil.
      </p>
      <p className="text-ink-faint text-sm">
        Supabase: {new URL(env.NEXT_PUBLIC_SUPABASE_URL).host}
      </p>
    </main>
  );
}
