import { Router } from "express";
import {
  createProject,
  deleteProject,
  getProjectById,
  listProjects,
  updateProject
} from "../controllers/projectController";
import { requireAuth } from "../middleware/auth";
import { validateRequest } from "../middleware/validate";
import {
  createProjectSchema,
  idParamSchema,
  listProjectsQuerySchema,
  updateProjectSchema
} from "../validators/projectValidators";

const router = Router();

router.use(requireAuth);
router.post("/", validateRequest({ body: createProjectSchema }), createProject);
router.get("/", validateRequest({ query: listProjectsQuerySchema }), listProjects);
router.get("/:id", validateRequest({ params: idParamSchema }), getProjectById);
router.put(
  "/:id",
  validateRequest({ params: idParamSchema, body: updateProjectSchema }),
  updateProject
);
router.delete("/:id", validateRequest({ params: idParamSchema }), deleteProject);

export default router;
