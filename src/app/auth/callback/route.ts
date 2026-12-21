import { NextResponse, type NextRequest } from "next/server";
import { createSsrClient } from "@/shared/lib/supabase-server";
import { safeNextPath } from "@/features/auth";

/** Exchanges the Google OAuth code for a session cookie, then goes back to `next`. */
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  if (!code) {
    return NextResponse.redirect(new URL("/ingresar?error=1", request.nextUrl.origin));
  }

  const supabase = await createSsrClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    return NextResponse.redirect(new URL("/ingresar?error=1", request.nextUrl.origin));
  }

  const next = safeNextPath(request.nextUrl.searchParams.get("next"));
  return NextResponse.redirect(new URL(next, request.nextUrl.origin));
}
