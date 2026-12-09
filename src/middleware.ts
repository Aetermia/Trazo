import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { env } from "@/shared/lib/env";
import type { Database } from "@/shared/types";

const PROTECTED_PREFIXES = ["/cuenta", "/crear", "/ingresar"];
const AUTH_PATH = "/ingresar";

export async function middleware(request: NextRequest) {
  const response = NextResponse.next({ request });
  const supabase = createMiddlewareClient(request, response);
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (isProtectedPath(request.nextUrl.pathname) && !user) {
    return redirectToLogin(request);
  }

  return response;
}

function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PREFIXES.some((prefix) => pathname.startsWith(prefix));
}

function redirectToLogin(request: NextRequest): NextResponse {
  const redirect = request.nextUrl.clone();
  redirect.pathname = AUTH_PATH;
  redirect.searchParams.set("next", request.nextUrl.pathname);
  return NextResponse.redirect(redirect);
}

function createMiddlewareClient(request: NextRequest, response: NextResponse) {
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
  matcher: ["/cuenta/:path*", "/crear/:path*"],
};
