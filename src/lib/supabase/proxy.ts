import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { guestPreviewEnabled } from "@/lib/guest/config";
import type { Database } from "@/types/database";

// Pages anyone can open without signing in.
const PUBLIC_PATHS = ["/login", "/auth"];

function isPublic(pathname: string) {
  return PUBLIC_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );
}

// Refreshes the Supabase session cookie on every request and redirects
// based on whether someone is signed in.
export async function updateSession(request: NextRequest) {
  // Temporary guest entry page; protected workspace routes still require a session.
  if (request.nextUrl.pathname === "/preview")
    return NextResponse.next({ request });

  let response = NextResponse.next({ request });

  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
          Object.entries(headers ?? {}).forEach(([key, value]) =>
            response.headers.set(key, value),
          );
        },
      },
    },
  );

  // getClaims() verifies the session token; do not trust getSession() here.
  const { data } = await supabase.auth.getClaims();
  const signedIn =
    Boolean(data?.claims) &&
    !(data?.claims?.app_metadata?.temporary_preview && !guestPreviewEnabled());
  const { pathname } = request.nextUrl;

  if (!signedIn && pathname.startsWith("/api/")) {
    return NextResponse.json(
      { error: { code: "UNAUTHENTICATED", message: "Please sign in again." } },
      { status: 401 },
    );
  }
  if (!signedIn && !isPublic(pathname)) {
    return redirectKeepingCookies(request, response, "/login");
  }
  if (signedIn && pathname === "/login") {
    return redirectKeepingCookies(request, response, "/dashboard");
  }
  if (pathname.startsWith("/api/"))
    response.headers.set("Cache-Control", "private, no-store");
  return response;
}

function redirectKeepingCookies(
  request: NextRequest,
  from: NextResponse,
  to: string,
) {
  const url = request.nextUrl.clone();
  url.pathname = to;
  url.search = "";
  const redirect = NextResponse.redirect(url);
  from.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
  return redirect;
}
