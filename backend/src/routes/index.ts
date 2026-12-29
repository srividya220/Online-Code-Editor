import { Router } from "express";
import { getDatabaseHealth } from "../config/database";
import { getJudge0ConfigStatus } from "../services/judge0Service";
import { sendSuccess } from "../utils/response";
import adminRoutes from "./adminRoutes";
import authRoutes from "./authRoutes";
import codeFileRoutes from "./codeFileRoutes";
import executionRoutes from "./executionRoutes";
import projectRoutes from "./projectRoutes";
import userRoutes from "./userRoutes";

const router = Router();

router.get("/health", (_req, res) => {
  const db = getDatabaseHealth();
  const judge0 = getJudge0ConfigStatus();
  sendSuccess(
    res,
    {
      status: db.connected ? "ok" : "degraded",
      timestamp: new Date().toISOString(),
      database: db,
      executionService: judge0
    },
    "Service health check"
  );
});

router.use("/auth", authRoutes);
router.use("/users", userRoutes);
router.use("/projects", projectRoutes);
router.use("/code", codeFileRoutes);
router.use("/executions", executionRoutes);
router.use("/admin", adminRoutes);

export default router;
