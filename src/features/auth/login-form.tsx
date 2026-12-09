"use client";

import { useState } from "react";
import { requestMagicLink } from "./actions";
import { Button, Field } from "@/shared/ui";

/**
 * Magic link login (SPEC phase 4). Email-only for the MVP local flow;
 * Google OAuth needs human dashboard config (SPEC section 14.3).
 */
export function LoginForm() {
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    const result = await requestMagicLink(new FormData(event.currentTarget));
    setPending(false);
    if (result.ok) setSent(true);
    else setError(result.error ?? "Error inesperado.");
  }

  if (sent) return <MailSentNotice />;

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3" noValidate>
      <LoginFormFields error={error} pending={pending} />
    </form>
  );
}

function LoginFormFields({ error, pending }: { error: string | null; pending: boolean }) {
  return (
    <>
      <Field label="Email" error={error ?? undefined}>
        {(id) => (
          <input
            id={id}
            name="email"
            type="email"
            autoComplete="email"
            required
            className="min-h-11 rounded-sm border border-line-strong bg-paper-raised px-3 text-[15px] focus:outline-accent"
          />
        )}
      </Field>
      <Button type="submit" disabled={pending}>
        {pending ? "Enviando…" : "Entrar con enlace"}
      </Button>
    </>
  );
}

function MailSentNotice() {
  return (
    <div className="rounded-sm border border-line bg-paper-raised p-4">
      <p className="font-display text-lg font-semibold">Revisá tu correo</p>
      <p className="mt-1 text-sm text-ink-soft">
        Te mandamos un enlace para entrar. Abilo desde el mismo navegador.
      </p>
      <p className="mt-2 text-xs text-ink-faint">
        En desarrollo el mail llega a Mailpit: http://127.0.0.1:54324
      </p>
    </div>
  );
}
