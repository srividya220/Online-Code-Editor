import type { SupportedLanguage } from "../config/languages";
import { CodeFile } from "../models/CodeFile";
import { Execution } from "../models/Execution";
import { Project } from "../models/Project";
import { User } from "../models/User";
import type { ExecutionStatus, UserRole } from "../types";
import { AppError } from "../utils/AppError";
import { getJudge0ConfigStatus } from "./judge0Service";

export async function getAdminDashboardStats() {
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);

  const [
    totalUsers,
    activeUsers,
    adminUsers,
    newUsersLast7Days,
    totalProjects,
    totalCodeFiles,
    totalExecutions,
    successfulExecutions,
    executionsLast24h,
    languageBreakdown,
    statusBreakdown,
    recentExecutions,
    recentUsers
  ] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ isActive: true }),
    User.countDocuments({ role: "admin" }),
    User.countDocuments({ createdAt: { $gte: sevenDaysAgo } }),
    Project.countDocuments(),
    CodeFile.countDocuments(),
    Execution.countDocuments(),
    Execution.countDocuments({ status: "Success" }),
    Execution.countDocuments({ createdAt: { $gte: twentyFourHoursAgo } }),
    Execution.aggregate([
      { $group: { _id: "$language", count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]),
    Execution.aggregate([
      { $group: { _id: "$status", count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]),
    Execution.find()
      .sort({ createdAt: -1 })
      .limit(8)
      .populate("user", "name email")
      .select("projectName language status executionTime memoryKb createdAt user"),
    User.find()
      .sort({ createdAt: -1 })
      .limit(6)
      .select("name email role isActive lastLoginAt createdAt")
  ]);

  const successRate =
    totalExecutions > 0
      ? Math.round((successfulExecutions / totalExecutions) * 100)
      : 0;

  return {
    stats: {
      totalUsers,
      activeUsers,
      inactiveUsers: totalUsers - activeUsers,
      adminUsers,
      newUsersLast7Days,
      totalProjects,
      totalCodeFiles,
      totalExecutions,
      successfulExecutions,
      executionsLast24h,
      successRate
    },
    languageBreakdown: languageBreakdown.map((item) => ({
      language: item._id,
      count: item.count
    })),
    statusBreakdown: statusBreakdown.map((item) => ({
      status: item._id,
      count: item.count
    })),
    recentExecutions: recentExecutions.map((exec) => {
      const populatedUser = exec.user as unknown as {
        _id?: { toString(): string };
        name?: string;
        email?: string;
      } | null;
      return {
        id: exec._id.toString(),
        projectName: exec.projectName,
        language: exec.language,
        status: exec.status,
        time: exec.executionTime !== null ? `${exec.executionTime.toFixed(3)}s` : "—",
        memory: exec.memoryKb !== null ? `${exec.memoryKb} KB` : "—",
        createdAt: exec.createdAt,
        user: populatedUser
          ? {
              id: populatedUser._id?.toString() || "",
              name: populatedUser.name || "Unknown",
              email: populatedUser.email || ""
            }
          : null
      };
    }),
    recentUsers: recentUsers.map((user) => ({
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
      isActive: user.isActive,
      lastLoginAt: user.lastLoginAt,
      createdAt: user.createdAt
    })),
    executionService: getJudge0ConfigStatus()
  };
}

export async function listUsersForAdmin(query: {
  search?: string;
  role?: UserRole;
  status?: "active" | "inactive";
  page: number;
  limit: number;
}) {
  const filter: Record<string, unknown> = {};
  if (query.role) filter.role = query.role;
  if (query.status === "active") filter.isActive = true;
  if (query.status === "inactive") filter.isActive = false;
  if (query.search) {
    const escaped = query.search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filter.$or = [
      { name: { $regex: escaped, $options: "i" } },
      { email: { $regex: escaped, $options: "i" } }
    ];
  }

  const skip = (query.page - 1) * query.limit;
  const [users, total] = await Promise.all([
    User.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(query.limit)
      .select("name email role isActive lastLoginAt createdAt updatedAt"),
    User.countDocuments(filter)
  ]);

  const userIds = users.map((u) => u._id);

  const [projectCounts, executionCounts] = await Promise.all([
    Project.aggregate([
      { $match: { owner: { $in: userIds } } },
      { $group: { _id: "$owner", count: { $sum: 1 } } }
    ]),
    Execution.aggregate([
      { $match: { user: { $in: userIds } } },
      { $group: { _id: "$user", count: { $sum: 1 } } }
    ])
  ]);

  const projectMap = new Map(projectCounts.map((p) => [String(p._id), p.count as number]));
  const execMap = new Map(executionCounts.map((e) => [String(e._id), e.count as number]));

  return {
    items: users.map((u) => ({
      id: u._id.toString(),
      name: u.name,
      email: u.email,
      role: u.role,
      isActive: u.isActive,
      lastLoginAt: u.lastLoginAt,
      createdAt: u.createdAt,
      updatedAt: u.updatedAt,
      projectCount: projectMap.get(u._id.toString()) ?? 0,
      executionCount: execMap.get(u._id.toString()) ?? 0
    })),
    pagination: {
      total,
      page: query.page,
      limit: query.limit,
      pages: Math.ceil(total / query.limit) || 1
    }
  };
}

export async function getUserDetailsForAdmin(userId: string) {
  const user = await User.findById(userId).select(
    "name email role isActive preferences lastLoginAt createdAt updatedAt"
  );
  if (!user) {
    throw new AppError("User not found.", 404, "USER_NOT_FOUND");
  }

  const [projectCount, codeFileCount, executionCount, recentProjects, recentExecutions] =
    await Promise.all([
      Project.countDocuments({ owner: user._id }),
      CodeFile.countDocuments({ owner: user._id }),
      Execution.countDocuments({ user: user._id }),
      Project.find({ owner: user._id })
        .sort({ updatedAt: -1 })
        .limit(10)
        .select("name language folder updatedAt"),
      Execution.find({ user: user._id })
        .sort({ createdAt: -1 })
        .limit(10)
        .select("projectName language status executionTime memoryKb createdAt")
    ]);

  return {
    user: {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
      isActive: user.isActive,
      preferences: user.preferences,
      lastLoginAt: user.lastLoginAt,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt
    },
    counts: {
      projects: projectCount,
      codeFiles: codeFileCount,
      executions: executionCount
    },
    recentProjects: recentProjects.map((p) => ({
      id: p._id.toString(),
      name: p.name,
      language: p.language,
      folder: p.folder,
      updatedAt: p.updatedAt
    })),
    recentExecutions: recentExecutions.map((e) => ({
      id: e._id.toString(),
      projectName: e.projectName,
      language: e.language,
      status: e.status,
      time: e.executionTime !== null ? `${e.executionTime.toFixed(3)}s` : "—",
      memory: e.memoryKb !== null ? `${e.memoryKb} KB` : "—",
      createdAt: e.createdAt
    }))
  };
}

export async function updateUserStatusForAdmin(
  adminId: string,
  targetUserId: string,
  isActive: boolean
) {
  if (adminId === targetUserId && !isActive) {
    throw new AppError(
      "You cannot deactivate your own administrator account.",
      400,
      "CANNOT_DEACTIVATE_SELF"
    );
  }

  const user = await User.findById(targetUserId).select(
    "name email role isActive lastLoginAt createdAt updatedAt"
  );
  if (!user) {
    throw new AppError("User not found.", 404, "USER_NOT_FOUND");
  }

  user.isActive = isActive;
  await user.save();

  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
    lastLoginAt: user.lastLoginAt,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt
  };
}

export async function listExecutionsForAdmin(query: {
  status?: ExecutionStatus;
  language?: SupportedLanguage;
  userId?: string;
  page: number;
  limit: number;
}) {
  const filter: Record<string, unknown> = {};
  if (query.status) filter.status = query.status;
  if (query.language) filter.language = query.language;
  if (query.userId) filter.user = query.userId;

  const skip = (query.page - 1) * query.limit;
  const [items, total] = await Promise.all([
    Execution.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(query.limit)
      .populate("user", "name email role"),
    Execution.countDocuments(filter)
  ]);

  return {
    items: items.map((exec) => {
      const populatedUser = exec.user as unknown as {
        _id?: { toString(): string };
        name?: string;
        email?: string;
        role?: string;
      } | null;
      return {
        id: exec._id.toString(),
        projectName: exec.projectName,
        language: exec.language,
        languageName: exec.languageName,
        status: exec.status,
        statusDescription: exec.judge0StatusDescription,
        stdout: exec.stdout,
        stderr: exec.stderr,
        compile_output: exec.compileOutput,
        errorDetails: exec.errorDetails,
        time: exec.executionTime !== null ? `${exec.executionTime.toFixed(3)}s` : "—",
        memory: exec.memoryKb !== null ? `${exec.memoryKb} KB` : "—",
        createdAt: exec.createdAt,
        user: populatedUser
          ? {
              id: populatedUser._id?.toString() || "",
              name: populatedUser.name || "Unknown",
              email: populatedUser.email || "",
              role: populatedUser.role || "user"
            }
          : null
      };
    }),
    pagination: {
      total,
      page: query.page,
      limit: query.limit,
      pages: Math.ceil(total / query.limit) || 1
    }
  };
}
