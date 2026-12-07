import { NextResponse, type NextRequest } from "next/server";

/**
 * Adds a request ID and a pre-launch noindex header. Security headers live in
 * next.config.ts so they apply to every response, including static assets.
 *
 * The admin area is also gated here: a request without a session cookie is
 * redirected to the sign-in page before any admin code runs. This is a coarse
 * gate only — every admin layout and action re-validates the session against
 * the database, so a forged cookie still fails.
 */

function sessionCookieName(): string {
  const siteEnv =
    process.env.SITE_ENV ??
    (process.env.NODE_ENV === "production" ? "production" : "development");
  return siteEnv === "production" ? "__Host-cas_session" : "cas_session";
}

export function middleware(request: NextRequest) {
  const requestId = crypto.randomUUID();
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-request-id", requestId);

  const { pathname } = request.nextUrl;

  // The free read-only preview has no persistent database or admin session.
  // Send the admin area home rather than showing a sign-in form that cannot work.
  if (process.env.PREVIEW_READ_ONLY === "true" && pathname.startsWith("/admin")) {
    const url = request.nextUrl.clone();
    url.pathname = "/";
    url.search = "";
    const redirect = NextResponse.redirect(url);
    redirect.headers.set("x-request-id", requestId);
    redirect.headers.set("X-Robots-Tag", "noindex, nofollow");
    redirect.headers.set("Cache-Control", "no-store");
    return redirect;
  }

  if (pathname.startsWith("/admin")) {
    const response = NextResponse.next({ request: { headers: requestHeaders } });
    response.headers.set("x-request-id", requestId);
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
    response.headers.set("Cache-Control", "no-store");

    if (pathname !== "/admin/login" && !request.cookies.get(sessionCookieName())) {
      const url = request.nextUrl.clone();
      url.pathname = "/admin/login";
      url.search = `?next=${encodeURIComponent(pathname)}`;
      const redirect = NextResponse.redirect(url);
      redirect.headers.set("x-request-id", requestId);
      redirect.headers.set("X-Robots-Tag", "noindex, nofollow");
      redirect.headers.set("Cache-Control", "no-store");
      return redirect;
    }

    return response;
  }

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("x-request-id", requestId);

  const indexable =
    process.env.SITE_INDEXABLE === "true" &&
    process.env.SITE_ENV === "production";

  if (!indexable) {
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|fonts/|images/|favicon.ico|icon.svg).*)",
  ],
};
