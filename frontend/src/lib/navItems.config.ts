import type { NavSection } from "@/types/dashboard.type";
import type { TRole } from "@/types/auth.type";
import { getDefaultDashboardRoute } from "@/utils/auth-utils";

export const getNavItemsByRole = (role: TRole): NavSection[] => {
  const dashboard = getDefaultDashboardRoute(role);

  if (role === "PLATFORM_ADMIN") {
    return [
      {
        title: "Platform",
        items: [
          { title: "Overview", href: dashboard, icon: "LayoutDashboard", roles: [role] },
          { title: "Organizations", href: "/admin/dashboard/organizations", icon: "Building2", roles: [role] },
          { title: "Plans", href: "/admin/dashboard/plans", icon: "Layers", roles: [role] },
          { title: "Users", href: "/admin/dashboard/users", icon: "Users", roles: [role] },
        ],
      },
      {
        title: "Finance",
        items: [
          { title: "Payments", href: "/admin/dashboard/payments", icon: "CreditCard", roles: [role] },
          { title: "Transactions", href: "/admin/dashboard/transactions", icon: "Receipt", roles: [role] },
        ],
      },
      {
        items: [
          { title: "My Profile", href: "/my-profile", icon: "User", roles: [role] },
        ],
      },
    ];
  }

  if (role === "ORG_ADMIN") {
    return [
      {
        title: "Workspace",
        items: [
          { title: "Overview", href: dashboard, icon: "LayoutDashboard", roles: [role] },
          { title: "Members", href: "/organization/dashboard/members", icon: "Users", roles: [role] },
          { title: "Organization settings", href: "/organization/dashboard/settings", icon: "Building2", roles: [role] },
          { title: "Subscription", href: "/organization/dashboard/billing", icon: "CreditCard", roles: [role] },
        ],
      },
      {
        title: "Finance",
        items: [
          { title: "Payments", href: "/organization/dashboard/payments", icon: "Receipt", roles: [role] },
          { title: "Transactions", href: "/organization/dashboard/transactions", icon: "ArrowLeftRight", roles: [role] },
        ],
      },
      {
        items: [
          { title: "My Profile", href: "/my-profile", icon: "User", roles: [role] },
        ],
      },
    ];
  }

  return [
    {
      items: [
        { title: "My Profile", href: "/my-profile", icon: "User", roles: [role] },
      ],
    },
  ];
};
