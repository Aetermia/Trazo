import Link from "next/link";

/** Friendly 404: unknown city, route or page. */
export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col items-center justify-center px-6 text-center">
      <h1 className="font-display text-3xl font-semibold">Acá no hay ningún trazo</h1>
      <p className="mt-2 text-[15px] text-ink-soft">
        Puede que el recorrido ya no esté, o que todavía no lleguemos a esa ciudad.
      </p>
      <Link href="/" className="mt-6 inline-flex min-h-12 items-center rounded-full bg-accent px-6 font-medium text-accent-ink shadow-soft">
        Volver al inicio
      </Link>
    </main>
  );
}
