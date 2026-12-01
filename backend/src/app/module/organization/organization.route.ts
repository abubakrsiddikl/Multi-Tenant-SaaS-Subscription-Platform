import { Router } from "express";
import { checkAuth } from "../../middleware/checkAuth";
import { UserRole } from "../common/common.interface";
import { OrganizationControllers } from "./organization.controller";
import {
  createOrganizationZodSchema,
  updateOrganizationZodSchema,
  updateOrganizationMemberRoleZodSchema,
  updateOrganizationStatusZodSchema,
} from "./organization.validation";
import { validateRequest } from "../../middleware/validateRequest";

const router = Router();

router.post(
  "/onboarding",
  validateRequest(createOrganizationZodSchema),
  OrganizationControllers.createForPaidOnboarding,
);
router.get(
  "/",
  checkAuth(UserRole.PLATFORM_ADMIN),
  OrganizationControllers.listOrganizations,
);
router.get(
  "/me",
  checkAuth(UserRole.ORG_ADMIN, UserRole.ORG_MEMBER),
  OrganizationControllers.getMine,
);
router.get(
  "/me/members",
  checkAuth(UserRole.ORG_ADMIN),
  OrganizationControllers.listMembers,
);
router.patch(
  "/me/members/:userId/role",
  checkAuth(UserRole.ORG_ADMIN),
  validateRequest(updateOrganizationMemberRoleZodSchema),
  OrganizationControllers.updateMemberRole,
);
router.delete(
  "/me/members/:userId",
  checkAuth(UserRole.ORG_ADMIN),
  OrganizationControllers.removeMember,
);
router.patch(
  "/me",
  checkAuth(UserRole.ORG_ADMIN),
  validateRequest(updateOrganizationZodSchema),
  OrganizationControllers.updateMine,
);
router.get(
  "/:id",
  checkAuth(UserRole.PLATFORM_ADMIN),
  OrganizationControllers.getOrganization,
);
router.patch(
  "/:id/status",
  checkAuth(UserRole.PLATFORM_ADMIN),
  validateRequest(updateOrganizationStatusZodSchema),
  OrganizationControllers.updateOrganizationStatus,
);

export const OrganizationRoutes = router;