import Link from "next/link";

/** Non-blocking login hint (SPEC section 2.11): visible, dismissible by nav. */
export function LoginHint({ show }: { show: boolean }) {
  if (!show) return null;

  return (
    <p className="mt-2 rounded-sm border border-line bg-paper-sunken px-2 py-1.5 text-sm text-ink">
      Para marcar y puntuar{" "}
      <Link href="/ingresar" className="font-medium text-accent underline">
        ingresá acá
      </Link>{" "}
      (no perdés el recorrido).
    </p>
  );
}
