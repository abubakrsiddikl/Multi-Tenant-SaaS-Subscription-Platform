import { Router } from "express";
import { checkAuth } from "../../middleware/checkAuth";
import { UserRole } from "../common/common.interface";
import { validateRequest } from "../../middleware/validateRequest";
import { InvitationControllers } from "./invitation.controller";
import {
  acceptInvitationZodSchema,
  createInvitationZodSchema,
} from "./invitation.validation";

const router = Router();

router.post(
  "/",
  checkAuth(UserRole.ORG_ADMIN),
  validateRequest(createInvitationZodSchema),
  InvitationControllers.create,
);
router.post(
  "/accept",
  validateRequest(acceptInvitationZodSchema),
  InvitationControllers.accept,
);
router.delete(
  "/:id",
  checkAuth(UserRole.ORG_ADMIN),
  InvitationControllers.revoke,
);

export const InvitationRoutes = router;