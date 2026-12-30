
import type { Request, Response } from "express";
import {
  getUserProfile,
  googleLoginUser,
  loginUser,
  registerUser
} from "../services/authService";
import { asyncHandler } from "../utils/asyncHandler";
import { sendSuccess } from "../utils/response";

export const register = asyncHandler(async (req: Request, res: Response) => {
  const result = await registerUser(req.body);
  sendSuccess(res, result, "Account created successfully.", 201);
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const result = await loginUser(req.body);
  sendSuccess(res, result, "Logged in successfully.");
});

export const googleLogin = asyncHandler(async (req: Request, res: Response) => {
  const result = await googleLoginUser({
    credential: req.body.credential
  });

  sendSuccess(res, result, "Google authentication successful.");
});

export const logout = asyncHandler(async (_req: Request, res: Response) => {
  // JWT is stateless; client clears token. Provided for clean REST parity & auditing.
  sendSuccess(res, { loggedOut: true }, "Logged out successfully.");
});

export const me = asyncHandler(async (req: Request, res: Response) => {
  const user = await getUserProfile(req.user!.id);
  sendSuccess(res, { user }, "Authenticated user retrieved.");
});
