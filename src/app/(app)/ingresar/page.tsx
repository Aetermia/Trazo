import { LoginForm } from "@/features/auth";

export const metadata = { title: "Ingresar" };

export default function LoginPage() {
  return (
    <main className="mx-auto w-full max-w-md px-4 py-8">
      <h1 className="font-display text-2xl font-semibold">Ingresar</h1>
      <p className="mt-1 mb-4 text-sm text-ink-soft">
        Te mandamos un enlace mágico a tu email: sin contraseña, sin vueltas.
      </p>
      <LoginForm />
    </main>
  );
}
