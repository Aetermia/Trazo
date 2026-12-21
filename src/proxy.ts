import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { env } from "@/shared/lib/env";
import type { Database } from "@/shared/types";

const PROTECTED_PREFIXES = ["/cuenta", "/crear", "/admin"];
const AUTH_PATH = "/ingresar";

/** Session refresh + auth redirects (Next 16 "proxy", formerly middleware). */
export async function proxy(request: NextRequest) {
  const response = NextResponse.next({ request });
  const supabase = createProxyClient(request, response);
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { pathname } = request.nextUrl;

  if (isProtectedPath(pathname) && !user) return redirectToLogin(request);
  // Already signed in: the login page sends you back where you were going.
  if (pathname === AUTH_PATH && user) return redirectToNext(request);

  return response;
}

function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PREFIXES.some((prefix) => pathname.startsWith(prefix));
}

function redirectToLogin(request: NextRequest): NextResponse {
  const redirect = request.nextUrl.clone();
  redirect.pathname = AUTH_PATH;
  redirect.search = "";
  redirect.searchParams.set("next", request.nextUrl.pathname);
  return NextResponse.redirect(redirect);
}

function redirectToNext(request: NextRequest): NextResponse {
  const next = request.nextUrl.searchParams.get("next") ?? "";
  const safe = next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : "/cuenta";
  return NextResponse.redirect(new URL(safe, request.nextUrl.origin));
}

function createProxyClient(request: NextRequest, response: NextResponse) {
  return createServerClient<Database>(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (cookiesToSet) => {
          for (const { name, value, options } of cookiesToSet) {
            response.cookies.set(name, value, options);
          }
        },
      },
    },
  );
}

export const config = {
  matcher: ["/cuenta/:path*", "/crear/:path*", "/admin/:path*", "/ingresar"],
};
