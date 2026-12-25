import { getSessionCookie } from "better-auth/cookies";
import { type NextRequest, NextResponse } from "next/server";
import { LOCALE_COOKIE, LOCALE_COOKIE_OPTIONS } from "@/shared/i18n/locale";
import { getLandingLocale, isPublicPath, routes } from "@/shared/routes.const";

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const landingLocale = getLandingLocale(pathname);

  if (landingLocale) {
    const response = NextResponse.next();
    response.cookies.set(LOCALE_COOKIE, landingLocale, LOCALE_COOKIE_OPTIONS);
    return response;
  }

  if (isPublicPath(pathname) || getSessionCookie(request)) {
    return NextResponse.next();
  }

  return NextResponse.redirect(new URL(routes.signIn, request.url));
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt|.*\\.(?:png|jpg|jpeg|gif|svg|webp|ico)$).*)",
  ],
};
