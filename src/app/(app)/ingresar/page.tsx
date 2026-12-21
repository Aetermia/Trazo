import { LoginForm, safeNextPath } from "@/features/auth";

// Reads the session or per-request data: blocking render (Next 16 cacheComponents).
export const instant = false;

export const metadata = { title: "Ingresar" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { next } = await searchParams;
  return (
    <main className="mx-auto w-full max-w-md px-5 py-10">
      <h1 className="font-display text-3xl font-semibold">Ingresar</h1>
      <p className="mt-2 mb-6 text-[15px] text-ink-soft">
        Te mandamos un código de 6 dígitos a tu email: sin contraseña, sin vueltas.
      </p>
      <div className="rounded-sm border border-line bg-paper-raised p-5 shadow-soft">
        <LoginForm next={safeNextPath(Array.isArray(next) ? next[0] : next)} />
      </div>
    </main>
  );
}
