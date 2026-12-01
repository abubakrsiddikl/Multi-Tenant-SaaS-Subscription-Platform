import { Router } from "express";
import { checkAuth } from "../../middleware/checkAuth";
import { UserRole } from "../common/common.interface";
import { PaymentControllers } from "./payment.controller";

const router = Router();

router.get(
  "/platform",
  checkAuth(UserRole.PLATFORM_ADMIN),
  PaymentControllers.listPlatformPayments,
);
router.get(
  "/history",
  checkAuth(UserRole.ORG_ADMIN),
  PaymentControllers.listOrganizationPayments,
);
router.get(
  "/:paymentId/invoice",
  checkAuth(UserRole.ORG_ADMIN),
  PaymentControllers.getInvoice,
);
router.post("/webhook", PaymentControllers.stripeWebhook);

export const PaymentRoutes = router;