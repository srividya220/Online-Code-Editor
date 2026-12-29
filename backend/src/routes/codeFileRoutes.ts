import { Router } from "express";
import {
  createCodeFile,
  deleteCodeFile,
  getCodeFileById,
  listCodeFiles,
  updateCodeFile
} from "../controllers/codeFileController";
import { requireAuth } from "../middleware/auth";
import { validateRequest } from "../middleware/validate";
import {
  createCodeFileSchema,
  listCodeFilesQuerySchema,
  updateCodeFileSchema
} from "../validators/codeFileValidators";
import { idParamSchema } from "../validators/projectValidators";

const router = Router();

router.use(requireAuth);
router.post("/", validateRequest({ body: createCodeFileSchema }), createCodeFile);
router.get("/", validateRequest({ query: listCodeFilesQuerySchema }), listCodeFiles);
router.get("/:id", validateRequest({ params: idParamSchema }), getCodeFileById);
router.put(
  "/:id",
  validateRequest({ params: idParamSchema, body: updateCodeFileSchema }),
  updateCodeFile
);
router.delete("/:id", validateRequest({ params: idParamSchema }), deleteCodeFile);

export default router;
