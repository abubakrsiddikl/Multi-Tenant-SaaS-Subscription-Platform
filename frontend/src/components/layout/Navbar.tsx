"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { backendRequest, queryKeys } from "@/services/query-api";
import type { IUser } from "@/types/auth.type";
import { getDefaultDashboardRoute } from "@/utils/auth-utils";

export default function Navbar() {
  const currentUser = useQuery({
    queryKey: queryKeys.currentUser,
    queryFn: () => backendRequest<IUser>("user/me"),
    retry: false,
  });
  const workspaceRoute = currentUser.data
    ? getDefaultDashboardRoute(currentUser.data.data.role)
    : null;

  return (
    <header className="border-b bg-background/90">
      <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 sm:px-8" aria-label="Main navigation">
        <Link className="font-semibold tracking-tight" href="/">
          SaaS Platform
        </Link>
        <div className="flex items-center gap-3">
          {currentUser.isPending ? (
            <span className="h-9 w-32 animate-pulse rounded-lg bg-muted" />
          ) : workspaceRoute ? (
            <Link
              className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
              href={workspaceRoute}
            >
              Go to your workspace
            </Link>
          ) : (
            <>
              <Link className="text-sm text-muted-foreground hover:text-foreground" href="/login">
                Sign in
              </Link>
              <Link className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground" href="/register">
                Create workspace
              </Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
