import { Router } from "express";
import { checkAuth } from "../../middleware/checkAuth";
import { UserRole } from "../common/common.interface";
import { TransactionControllers } from "./transaction.controller";

const router = Router();

router.get(
  "/platform",
  checkAuth(UserRole.PLATFORM_ADMIN),
  TransactionControllers.listPlatformTransactions,
);
router.get(
  "/",
  checkAuth(UserRole.ORG_ADMIN),
  TransactionControllers.listOrganizationTransactions,
);

export const TransactionRoutes = router;