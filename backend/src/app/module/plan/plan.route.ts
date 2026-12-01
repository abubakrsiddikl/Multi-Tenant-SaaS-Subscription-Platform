import { Router } from "express";
import { checkAuth } from "../../middleware/checkAuth";
import { UserRole } from "../common/common.interface";
import { PlanControllers } from "./plan.controller";
import { createPlanZodSchema, updatePlanZodSchema } from "./plan.validation";
import { validateRequest } from "../../middleware/validateRequest";

const router = Router();

router.get("/", PlanControllers.list);
router.post(
  "/",
  checkAuth(UserRole.PLATFORM_ADMIN),
  validateRequest(createPlanZodSchema),
  PlanControllers.create,
);
router.patch(
  "/:id",
  checkAuth(UserRole.PLATFORM_ADMIN),
  validateRequest(updatePlanZodSchema),
  PlanControllers.update,
);
router.delete(
  "/:id",
  checkAuth(UserRole.PLATFORM_ADMIN),
  PlanControllers.disable,
);

export const PlanRoutes = router;