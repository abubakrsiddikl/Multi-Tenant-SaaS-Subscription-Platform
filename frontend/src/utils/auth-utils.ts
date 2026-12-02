import type { TRole } from "@/types/auth.type";

export type RouteOwner = "PLATFORM_ADMIN" | "ORGANIZATION" | "COMMON";

export const authRoutes = [
  "/login",
  "/register",
];

const isUnder = (pathname: string, basePath: string) =>
  pathname === basePath || pathname.startsWith(`${basePath}/`);

export const isAuthRoute = (pathname: string) =>
  authRoutes.includes(pathname);

export const getRouteOwner = (pathname: string): RouteOwner | null => {
  if (isUnder(pathname, "/admin")) {
    return "PLATFORM_ADMIN";
  }
  if (isUnder(pathname, "/organization")) {
    return "ORGANIZATION";
  }
  if (pathname === "/my-profile") {
    return "COMMON";
  }
  return null;
};

export const getDefaultDashboardRoute = (role: TRole): string => {
  if (role === "PLATFORM_ADMIN") {
    return "/admin/dashboard";
  }
  if (role === "ORG_ADMIN") {
    return "/organization/dashboard";
  }
  return "/my-profile";
};

export const isValidRedirectForRole = (
  redirectPath: string,
  role: TRole,
): boolean => {
  if (
    !redirectPath.startsWith("/") ||
    redirectPath.startsWith("//") ||
    redirectPath.includes("\\")
  ) {
    return false;
  }

  const routeOwner = getRouteOwner(redirectPath);

  if (routeOwner === null || routeOwner === "COMMON") {
    return true;
  }
  if (routeOwner === "PLATFORM_ADMIN") {
    return role === "PLATFORM_ADMIN";
  }
  return role === "ORG_ADMIN";
};
