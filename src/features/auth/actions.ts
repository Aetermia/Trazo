"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createSsrClient } from "@/shared/lib/supabase-server";
import { safeNextPath } from "./safe-next";

const emailSchema = z.string().trim().email();
const tokenSchema = z.string().trim().regex(/^\d{6}$/);

export interface AuthResult {
  ok: boolean;
  error?: string;
}

/** Sends a 6-digit login code (SPEC v2 rule 6; SPEC section 3: OTP over magic link). */
export async function requestLoginCode(formData: FormData): Promise<AuthResult> {
  const email = emailSchema.safeParse(formData.get("email"));
  if (!email.success) {
    return { ok: false, error: "Ingresá un email válido." };
  }

  const supabase = await createSsrClient();
  const { error } = await supabase.auth.signInWithOtp({ email: email.data });
  if (error) {
    return { ok: false, error: "No pudimos enviar el código. Probá de nuevo." };
  }
  return { ok: true };
}

/** Verifies the 6-digit code and creates the session in place (no redirect). */
export async function verifyLoginCode(formData: FormData): Promise<AuthResult> {
  const email = emailSchema.safeParse(formData.get("email"));
  const token = tokenSchema.safeParse(formData.get("token"));
  if (!email.success || !token.success) {
    return { ok: false, error: "Ingresá el código de 6 dígitos que te enviamos." };
  }

  const supabase = await createSsrClient();
  const { error } = await supabase.auth.verifyOtp({
    email: email.data,
    token: token.data,
    type: "email",
  });
  if (error) {
    return { ok: false, error: "El código no coincide o venció. Pedí uno nuevo." };
  }
  return { ok: true };
}

/** Google OAuth needs the provider enabled in Supabase (SPEC section 14.4). */
export async function signInWithGoogle(formData: FormData): Promise<void> {
  const supabase = await createSsrClient();
  const origin = (await headers()).get("origin") ?? process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const next = safeNextPath(formData.get("next"));
  const { data } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${origin}/auth/callback?next=${encodeURIComponent(next)}` },
  });
  if (data?.url) redirect(data.url);
}

export async function signOut(): Promise<void> {
  const supabase = await createSsrClient();
  await supabase.auth.signOut();
  redirect("/");
}
