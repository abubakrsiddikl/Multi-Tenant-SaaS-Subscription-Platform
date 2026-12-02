"use client";

import { useQuery } from "@tanstack/react-query";
import DashboardSidebarContent from "./DashboardSidebarContent";
import type { NavSection } from "@/types/dashboard.type";
import { getNavItemsByRole } from "@/lib/navItems.config";
import { getDefaultDashboardRoute } from "@/utils/auth-utils";
import { backendRequest, queryKeys } from "@/services/query-api";
import type { IUser } from "@/types/auth.type";
import { ErrorState, LoadingState } from "@/components/modules/Management/shared";

const DashboardSidebar = () => {
  const user = useQuery({
    queryKey: queryKeys.currentUser,
    queryFn: () => backendRequest<IUser>("user/me"),
  });

  if (user.isPending) {
    return (
      <aside className="hidden w-64 shrink-0 border-r bg-card p-4 md:block">
        <LoadingState label="Loading menu..." />
      </aside>
    );
  }
  if (user.isError) {
    return (
      <aside className="hidden w-64 shrink-0 border-r bg-card p-4 md:block">
        <ErrorState message={user.error.message} />
      </aside>
    );
  }

  const userInfo = user.data.data;
  const navItems: NavSection[] = getNavItemsByRole(userInfo.role);
  const dashboardHome = getDefaultDashboardRoute(userInfo.role);

  return (
    <DashboardSidebarContent
      userInfo={userInfo}
      navItems={navItems}
      dashboardHome={dashboardHome}
    />
  );
};

export default DashboardSidebar;
