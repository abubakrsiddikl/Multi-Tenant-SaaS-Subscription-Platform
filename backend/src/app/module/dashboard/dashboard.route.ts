import { Router } from "express";
import { checkAuth } from "../../middleware/checkAuth";
import { UserRole } from "../common/common.interface";
import { DashboardControllers } from "./dashboard.controller";

const router = Router();

router.get(
  "/platform",
  checkAuth(UserRole.PLATFORM_ADMIN),
  DashboardControllers.getPlatformOverview,
);
router.get(
  "/organization",
  checkAuth(UserRole.ORG_ADMIN),
  DashboardControllers.getOrganizationOverview,
);

export const DashboardRoutes = router;