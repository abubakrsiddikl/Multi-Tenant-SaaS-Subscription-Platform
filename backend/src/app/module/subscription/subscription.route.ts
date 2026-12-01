import { Router } from "express";
import { checkAuth } from "../../middleware/checkAuth";
import { UserRole } from "../common/common.interface";
import { validateRequest } from "../../middleware/validateRequest";
import { SubscriptionControllers } from "./subscription.controller";
import { startSubscriptionZodSchema } from "./subscription.validation";

const router = Router();

router.get(
  "/current",
  checkAuth(UserRole.ORG_ADMIN),
  SubscriptionControllers.getCurrent,
);
router.post(
  "/checkout",
  checkAuth(UserRole.ORG_ADMIN),
  validateRequest(startSubscriptionZodSchema),
  SubscriptionControllers.startCheckout,
);
router.patch(
  "/plan",
  checkAuth(UserRole.ORG_ADMIN),
  validateRequest(startSubscriptionZodSchema),
  SubscriptionControllers.changePlan,
);
router.post(
  "/cancel",
  checkAuth(UserRole.ORG_ADMIN),
  SubscriptionControllers.cancel,
);

export const SubscriptionRoutes = router;