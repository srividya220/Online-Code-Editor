import type { Request, Response } from "express";
import {
  createCodeFile as createCodeFileService,
  deleteCodeFile as deleteCodeFileService,
  getCodeFileById as getCodeFileByIdService,
  listCodeFiles as listCodeFilesService,
  updateCodeFile as updateCodeFileService
} from "../services/codeFileService";
import { asyncHandler } from "../utils/asyncHandler";
import { sendSuccess } from "../utils/response";

export const createCodeFile = asyncHandler(async (req: Request, res: Response) => {
  const file = await createCodeFileService(req.user!.id, req.body);
  sendSuccess(res, file, "Code file created successfully.", 201);
});

export const listCodeFiles = asyncHandler(async (req: Request, res: Response) => {
  const files = await listCodeFilesService(
    req.user!.id,
    req.query as unknown as {
      projectId?: string;
      language?: "python" | "javascript" | "typescript" | "java" | "c" | "cpp";
    }
  );
  sendSuccess(res, { items: files }, "Code files retrieved.");
});

export const getCodeFileById = asyncHandler(async (req: Request, res: Response) => {
  const file = await getCodeFileByIdService(req.user!.id, String(req.params.id));
  sendSuccess(res, file, "Code file retrieved.");
});

export const updateCodeFile = asyncHandler(async (req: Request, res: Response) => {
  const file = await updateCodeFileService(req.user!.id, String(req.params.id), req.body);
  sendSuccess(res, file, "Code file saved successfully.");
});

export const deleteCodeFile = asyncHandler(async (req: Request, res: Response) => {
  const result = await deleteCodeFileService(req.user!.id, String(req.params.id));
  sendSuccess(res, result, "Code file deleted successfully.");
});
