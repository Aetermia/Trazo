"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createSsrClient } from "@/shared/lib/supabase-server";

const emailSchema = z.string().trim().email();

export interface AuthResult {
  ok: boolean;
  error?: string;
}

/** Sends a magic link. Local dev delivers to Mailpit (http://127.0.0.1:54324). */
export async function requestMagicLink(formData: FormData): Promise<AuthResult> {
  const email = emailSchema.safeParse(formData.get("email"));
  if (!email.success) {
    return { ok: false, error: "Ingresá un email válido." };
  }

  const supabase = await createSsrClient();
  const origin = (await headers()).get("origin") ?? "http://localhost:3000";
  const { error } = await supabase.auth.signInWithOtp({
    email: email.data,
    options: { emailRedirectTo: `${origin}/auth/callback` },
  });

  if (error) {
    return { ok: false, error: "No pudimos enviar el enlace. Probá de nuevo." };
  }
  return { ok: true };
}

export async function signOut(): Promise<void> {
  const supabase = await createSsrClient();
  await supabase.auth.signOut();
  redirect("/");
}
