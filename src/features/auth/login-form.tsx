"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { requestLoginCode, signInWithGoogle, verifyLoginCode } from "./actions";
import { Button, Field } from "@/shared/ui";

const inputClass =
  "min-h-11 rounded-sm border border-line-strong bg-paper-raised px-3 text-[15px] focus:outline-accent";

/**
 * Login with Google or a 6-digit email code (SPEC v2 rule 6). No magic link:
 * the code creates the session in place, which works inside the installed PWA.
 */
export function LoginForm({ next = "/cuenta" }: { next?: string }) {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const router = useRouter();

  if (sent) {
    return (
      <CodeStep
        email={email}
        onVerified={() => {
          router.replace(next);
          router.refresh();
        }}
        onBack={() => setSent(false)}
      />
    );
  }

  return <EmailPanel email={email} setEmail={setEmail} onSent={() => setSent(true)} next={next} />;
}

function EmailPanel({
  email,
  setEmail,
  onSent,
  next,
}: {
  email: string;
  setEmail: (value: string) => void;
  onSent: () => void;
  next: string;
}) {
  return (
    <div className="flex flex-col gap-3">
      <CodeRequestForm email={email} setEmail={setEmail} onSent={onSent} />
      <p className="text-center text-xs text-ink-faint">o</p>
      <form action={signInWithGoogle}>
        <input type="hidden" name="next" value={next} />
        <Button type="submit" variant="secondary" className="w-full">
          Entrar con Google
        </Button>
      </form>
    </div>
  );
}

function CodeRequestForm({
  email,
  setEmail,
  onSent,
}: {
  email: string;
  setEmail: (value: string) => void;
  onSent: () => void;
}) {
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function requestCode(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true); setError(null);
    const result = await requestLoginCode(new FormData(event.currentTarget));
    setPending(false);
    if (result.ok) onSent();
    else setError(result.error ?? "Error inesperado.");
  }

  return (
    <form onSubmit={requestCode} className="flex flex-col gap-3" noValidate>
      <EmailField email={email} setEmail={setEmail} error={error} />
      <Button type="submit" disabled={pending}>
        {pending ? "Enviando…" : "Entrar con código"}
      </Button>
    </form>
  );
}

function EmailField({
  email,
  setEmail,
  error,
}: {
  email: string;
  setEmail: (value: string) => void;
  error: string | null;
}) {
  return (
    <Field label="Email" error={error ?? undefined}>
      {(id) => (
        <input
          id={id}
          name="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={inputClass}
        />
      )}
    </Field>
  );
}

function CodeStep({ email, onVerified, onBack }: { email: string; onVerified: () => void; onBack: () => void }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function verify(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    const result = await verifyLoginCode(new FormData(event.currentTarget));
    setPending(false);
    if (result.ok) onVerified();
    else setError(result.error ?? "Error inesperado.");
  }

  return (
    <form onSubmit={verify} className="flex flex-col gap-3" noValidate>
      <p className="text-sm text-ink-soft">
        Te mandamos un código de 6 dígitos a <strong>{email}</strong>.
      </p>
      <CodeField error={error} />
      <input type="hidden" name="email" value={email} />
      <Button type="submit" disabled={pending}>
        {pending ? "Verificando…" : "Verificar código"}
      </Button>
      <Button type="button" variant="ghost" onClick={onBack}>
        Usar otro email
      </Button>
    </form>
  );
}

function CodeField({ error }: { error: string | null }) {
  return (
    <Field label="Código" error={error ?? undefined}>
      {(id) => (
        <input
          id={id}
          name="token"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="\d{6}"
          maxLength={6}
          required
          className="tnum min-h-11 rounded-sm border border-line-strong bg-paper-raised px-3 text-lg tracking-[0.3em] focus:outline-accent"
        />
      )}
    </Field>
  );
}
