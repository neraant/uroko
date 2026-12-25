import { getSessionCookie } from "better-auth/cookies";
import { type NextRequest, NextResponse } from "next/server";
import { LOCALE_COOKIE_OPTIONS } from "@/shared/i18n/locale-cookie.const";
import { getLandingLocale, getSignInPath, isPublicPath, REQUEST_PATH_HEADER } from "@/shared/routes.const";

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const path = `${pathname}${search}`;
  const landingLocale = getLandingLocale(pathname);

  if (landingLocale) {
    const response = NextResponse.next();
    response.cookies.set({ ...LOCALE_COOKIE_OPTIONS, value: landingLocale });
    return response;
  }

  if (isPublicPath(pathname) || getSessionCookie(request)) {
    const headers = new Headers(request.headers);
    headers.set(REQUEST_PATH_HEADER, path);
    return NextResponse.next({ request: { headers } });
  }

  return NextResponse.redirect(new URL(getSignInPath(path), request.url));
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt|.*\\.(?:png|jpg|jpeg|gif|svg|webp|ico)$).*)",
  ],
};
