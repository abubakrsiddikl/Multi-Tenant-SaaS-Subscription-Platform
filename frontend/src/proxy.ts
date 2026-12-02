import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import jwt, { type JwtPayload } from "jsonwebtoken";
import type { TRole } from "./types/auth.type";
import {
  getDefaultDashboardRoute,
  getRouteOwner,
  isAuthRoute,
} from "./utils/auth-utils";

export function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const accessToken = request.cookies.get("accessToken")?.value;

  let userRole: TRole | null = null;
  if (accessToken) {
    try {
      const verifiedToken: JwtPayload | string = jwt.verify(
        accessToken,
        process.env.JWT_ACCESS_SECRET as string,
      );
      if (typeof verifiedToken !== "string") {
        userRole = verifiedToken.role as TRole;
      }
    } catch {
      const response = NextResponse.redirect(new URL("/login", request.url));
      response.cookies.set("accessToken", "", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
        path: "/",
        expires: new Date(0),
      });
      return response;
    }
  }

  const routeOwner = getRouteOwner(pathname);
  if (accessToken && userRole && isAuthRoute(pathname)) {
    return NextResponse.redirect(
      new URL(getDefaultDashboardRoute(userRole), request.url),
    );
  }

  if (routeOwner === null) {
    return NextResponse.next();
  }

  if (!accessToken || !userRole) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (routeOwner === "COMMON") {
    return NextResponse.next();
  }

  const isAuthorized =
    routeOwner === "PLATFORM_ADMIN"
      ? userRole === "PLATFORM_ADMIN"
      : userRole === "ORG_ADMIN";

  if (!isAuthorized) {
    return NextResponse.redirect(
      new URL(getDefaultDashboardRoute(userRole), request.url),
    );
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico, sitemap.xml, robots.txt (metadata files)
     */
    "/((?!api|_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt|.well-known).*)",
  ],
};