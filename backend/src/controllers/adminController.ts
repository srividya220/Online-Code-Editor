import type { Request, Response } from "express";
import {
  getAdminDashboardStats,
  getUserDetailsForAdmin,
  listExecutionsForAdmin,
  listUsersForAdmin,
  updateUserStatusForAdmin
} from "../services/adminService";
import type { ExecutionStatus, UserRole } from "../types";
import { asyncHandler } from "../utils/asyncHandler";
import { sendSuccess } from "../utils/response";

export const getDashboard = asyncHandler(async (_req: Request, res: Response) => {
  const data = await getAdminDashboardStats();
  sendSuccess(res, data, "Admin dashboard metrics retrieved.");
});

export const listUsers = asyncHandler(async (req: Request, res: Response) => {
  const data = await listUsersForAdmin(
    req.query as unknown as {
      search?: string;
      role?: UserRole;
      status?: "active" | "inactive";
      page: number;
      limit: number;
    }
  );
  sendSuccess(res, data, "Users retrieved.");
});

export const getUserDetails = asyncHandler(async (req: Request, res: Response) => {
  const data = await getUserDetailsForAdmin(String(req.params.id));
  sendSuccess(res, data, "User details retrieved.");
});

export const updateUserStatus = asyncHandler(async (req: Request, res: Response) => {
  const user = await updateUserStatusForAdmin(
    req.user!.id,
    String(req.params.id),
    req.body.isActive
  );
  sendSuccess(
    res,
    { user },
    `User account ${user.isActive ? "activated" : "deactivated"} successfully.`
  );
});

export const listExecutions = asyncHandler(async (req: Request, res: Response) => {
  const data = await listExecutionsForAdmin(
    req.query as unknown as {
      status?: ExecutionStatus;
      language?: "python" | "javascript" | "typescript" | "java" | "c" | "cpp";
      userId?: string;
      page: number;
      limit: number;
    }
  );
  sendSuccess(res, data, "Executions retrieved.");
});
