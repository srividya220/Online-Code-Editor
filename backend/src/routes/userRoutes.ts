import { Router } from "express";
import { getProfile, updateProfile } from "../controllers/userController";
import { requireAuth } from "../middleware/auth";
import { validateRequest } from "../middleware/validate";
import { updateProfileSchema } from "../validators/userValidators";

const router = Router();

router.use(requireAuth);
router.get("/profile", getProfile);
router.put("/profile", validateRequest({ body: updateProfileSchema }), updateProfile);

export default router;
