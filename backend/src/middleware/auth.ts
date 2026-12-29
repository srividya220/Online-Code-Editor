import type { NextFunction, Request, Response } from "express";
import { User } from "../models/User";
import type { UserRole } from "../types";
import { AppError } from "../utils/AppError";
import { asyncHandler } from "../utils/asyncHandler";
import { verifyAccessToken } from "../utils/jwt";

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) return null;
  const token = header.slice(7).trim();
  return token || null;
}

export const requireAuth = asyncHandler(
  async (req: Request, _res: Response, next: NextFunction) => {
    const token = extractBearerToken(req);
    if (!token) {
      throw new AppError("Authentication required. Please log in.", 401, "AUTH_REQUIRED");
    }

    let payload;
    try {
      payload = verifyAccessToken(token);
    } catch (err) {
      if (err instanceof AppError) throw err;
      throw new AppError(
        "Invalid or expired authentication token.",
        401,
        "INVALID_TOKEN"
      );
    }

    const user = await User.findById(payload.sub).select("name email role isActive");
    if (!user) {
      throw new AppError("User account no longer exists.", 401, "USER_NOT_FOUND");
    }

    if (!user.isActive) {
      throw new AppError(
        "Your account has been deactivated. Contact an administrator.",
        403,
        "ACCOUNT_DEACTIVATED"
      );
    }

    req.user = {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
      isActive: user.isActive
    };

    next();
  }
);

export const requireRole = (...allowedRoles: UserRole[]) => {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      return next(new AppError("Authentication required.", 401, "AUTH_REQUIRED"));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError(
          "You do not have permission to perform this action.",
          403,
          "FORBIDDEN"
        )
      );
    }

    next();
  };
};
