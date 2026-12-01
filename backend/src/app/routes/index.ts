import { Router } from "express";
import { UserRoutes } from "../module/user/user.route";
import { AuthRoutes } from "../module/auth/auth.route";
import { InvitationRoutes } from "../module/invitation/invitation.route";
import { OrganizationRoutes } from "../module/organization/organization.route";
import { PaymentRoutes } from "../module/payment/payment.route";
import { PlanRoutes } from "../module/plan/plan.route";
import { SubscriptionRoutes } from "../module/subscription/subscription.route";
import { TransactionRoutes } from "../module/transaction/transaction.route";
import { DashboardRoutes } from "../module/dashboard/dashboard.route";

export const router = Router();

const moduleRoutes = [
  {
    path: "/user",
    route: UserRoutes,
  },
  {
    path: "/auth",
    route: AuthRoutes,
  },
  {
    path: "/organizations",
    route: OrganizationRoutes,
  },
  {
    path: "/plans",
    route: PlanRoutes,
  },
  {
    path: "/subscriptions",
    route: SubscriptionRoutes,
  },
  {
    path: "/payments",
    route: PaymentRoutes,
  },
  {
    path: "/transactions",
    route: TransactionRoutes,
  },
  {
    path: "/invitations",
    route: InvitationRoutes,
  },
  {
    path: "/dashboard",
    route: DashboardRoutes,
  },
];

moduleRoutes.forEach((route) => {
  router.use(route.path, route.route);
});
