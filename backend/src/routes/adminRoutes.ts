import { Router } from "express";
import {
  getDashboard,
  getUserDetails,
  listExecutions,
  listUsers,
  updateUserStatus
} from "../controllers/adminController";
import { requireAuth, requireRole } from "../middleware/auth";
import { validateRequest } from "../middleware/validate";
import {
  adminExecutionsQuerySchema,
  adminUsersQuerySchema,
  updateUserStatusSchema
} from "../validators/adminValidators";
import { idParamSchema } from "../validators/projectValidators";

const router = Router();

router.use(requireAuth, requireRole("admin"));

router.get("/dashboard", getDashboard);
router.get("/users", validateRequest({ query: adminUsersQuerySchema }), listUsers);
router.get("/users/:id", validateRequest({ params: idParamSchema }), getUserDetails);
router.patch(
  "/users/:id/status",
  validateRequest({ params: idParamSchema, body: updateUserStatusSchema }),
  updateUserStatus
);
router.get(
  "/executions",
  validateRequest({ query: adminExecutionsQuerySchema }),
  listExecutions
);

export default router;
