
"use client";

import { useQuery } from "@tanstack/react-query";
import DashboardNavbarContent from "./DashboardNavbarContent";
import { getDefaultDashboardRoute } from "@/utils/auth-utils";
import { getNavItemsByRole } from "@/lib/navItems.config";
import { backendRequest, queryKeys } from "@/services/query-api";
import type { IUser } from "@/types/auth.type";
import { ErrorState, LoadingState } from "@/components/modules/Management/shared";

const DashboardNavbar = () => {
  const user = useQuery({
    queryKey: queryKeys.currentUser,
    queryFn: () => backendRequest<IUser>("user/me"),
  });

  if (user.isPending) {
    return (
      <header className="h-16 border-b px-4 py-3">
        <LoadingState label="Loading account..." />
      </header>
    );
  }
  if (user.isError) {
    return (
      <header className="h-16 border-b px-4 py-3">
        <ErrorState message={user.error.message} />
      </header>
    );
  }

  const userInfo = user.data.data;
  const navItems = getNavItemsByRole(userInfo.role);
  const dashboardHome = getDefaultDashboardRoute(userInfo.role);

  return (
    <DashboardNavbarContent
      userInfo={userInfo}
      navItems={navItems}
      dashboardHome={dashboardHome}
    />
  );
};

export default DashboardNavbar;
