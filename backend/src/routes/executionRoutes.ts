import { Router } from "express";
import {
  getExecutionById,
  getHistory,
  listLanguages,
  runCode
} from "../controllers/executionController";
import { requireAuth } from "../middleware/auth";
import { executionLimiter } from "../middleware/rateLimiter";
import { validateRequest } from "../middleware/validate";
import {
  executionHistoryQuerySchema,
  runExecutionSchema
} from "../validators/executionValidators";
import { idParamSchema } from "../validators/projectValidators";

const router = Router();

router.use(requireAuth);
router.get("/languages", listLanguages);
router.post(
  "/run",
  executionLimiter,
  validateRequest({ body: runExecutionSchema }),
  runCode
);
router.get(
  "/history",
  validateRequest({ query: executionHistoryQuerySchema }),
  getHistory
);
router.get("/:id", validateRequest({ params: idParamSchema }), getExecutionById);

export default router;
