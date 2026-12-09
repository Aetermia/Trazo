import { createSsrClient } from "@/shared/lib/supabase-server";

export interface SessionInfo {
  ok: boolean;
  userId: string;
}

/** Server Actions must verify session before writing (SPEC section 10). */
export async function authGuard(): Promise<SessionInfo> {
  const supabase = await createSsrClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return user ? { ok: true, userId: user.id } : { ok: false, userId: "" };
}
