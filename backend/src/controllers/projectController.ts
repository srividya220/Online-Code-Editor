import type { Request, Response } from "express";
import {
  createProject as createProjectService,
  deleteProject as deleteProjectService,
  getProjectById as getProjectByIdService,
  listProjects as listProjectsService,
  updateProject as updateProjectService
} from "../services/projectService";
import { asyncHandler } from "../utils/asyncHandler";
import { sendSuccess } from "../utils/response";

export const createProject = asyncHandler(async (req: Request, res: Response) => {
  const project = await createProjectService(req.user!.id, req.body);
  sendSuccess(res, project, "Project created successfully.", 201);
});

export const listProjects = asyncHandler(async (req: Request, res: Response) => {
  const result = await listProjectsService(
    req.user!.id,
    req.query as unknown as {
      search?: string;
      language?: "python" | "javascript" | "typescript" | "java" | "c" | "cpp";
      folder?: string;
      page: number;
      limit: number;
    }
  );
  sendSuccess(res, result, "Projects retrieved.");
});

export const getProjectById = asyncHandler(async (req: Request, res: Response) => {
  const project = await getProjectByIdService(req.user!.id, String(req.params.id));
  sendSuccess(res, project, "Project retrieved.");
});

export const updateProject = asyncHandler(async (req: Request, res: Response) => {
  const project = await updateProjectService(req.user!.id, String(req.params.id), req.body);
  sendSuccess(res, project, "Project updated successfully.");
});

export const deleteProject = asyncHandler(async (req: Request, res: Response) => {
  const result = await deleteProjectService(req.user!.id, String(req.params.id));
  sendSuccess(res, result, "Project deleted successfully.");
});
