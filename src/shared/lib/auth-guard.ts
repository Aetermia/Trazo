import { createSsrClient } from "@/shared/lib/supabase-server";

export interface SessionInfo {
  ok: boolean;
  userId: string;
  role: "user" | "creator" | "admin";
}

/** Server Actions must verify session before writing (SPEC section 10). */
export async function authGuard(): Promise<SessionInfo> {
  const supabase = await createSsrClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { ok: false, userId: "", role: "user" };

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  return {
    ok: true,
    userId: user.id,
    role: (profile?.role as SessionInfo["role"]) ?? "user",
  };
}
