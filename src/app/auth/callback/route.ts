import { NextResponse, type NextRequest } from "next/server";
import { createSsrClient } from "@/shared/lib/supabase-server";

/** Exchanges the magic-link code for a session cookie (SPEC phase 4). */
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

  return NextResponse.redirect(new URL("/cuenta", request.nextUrl.origin));
}
