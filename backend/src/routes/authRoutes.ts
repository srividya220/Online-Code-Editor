import { Router } from "express";
import { login, logout, me, register } from "../controllers/authController";
import { requireAuth } from "../middleware/auth";
import { authLimiter } from "../middleware/rateLimiter";
import { validateRequest } from "../middleware/validate";
import { loginSchema, registerSchema } from "../validators/authValidators";

const router = Router();

router.post("/register", authLimiter, validateRequest({ body: registerSchema }), register);
router.post("/login", authLimiter, validateRequest({ body: loginSchema }), login);
router.post("/logout", requireAuth, logout);
router.get("/me", requireAuth, me);

export default router;
