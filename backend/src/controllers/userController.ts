import type { Request, Response } from "express";
import { getUserProfile, updateUserProfile } from "../services/authService";
import { asyncHandler } from "../utils/asyncHandler";
import { sendSuccess } from "../utils/response";

export const getProfile = asyncHandler(async (req: Request, res: Response) => {
  const user = await getUserProfile(req.user!.id);
  sendSuccess(res, { user }, "Profile retrieved.");
});

export const updateProfile = asyncHandler(async (req: Request, res: Response) => {
  const user = await updateUserProfile(req.user!.id, req.body);
  sendSuccess(res, { user }, "Profile updated successfully.");
});
