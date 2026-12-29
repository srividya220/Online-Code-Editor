import type { Request, Response } from "express";
import {
  executeAndRecordCode,
  getExecutionById as getExecutionByIdService,
  getExecutionHistory as getExecutionHistoryService
} from "../services/executionService";
import { getSupportedLanguages } from "../services/judge0Service";
import type { ExecutionStatus } from "../types";
import { asyncHandler } from "../utils/asyncHandler";
import { sendSuccess } from "../utils/response";

export const runCode = asyncHandler(async (req: Request, res: Response) => {
  const execution = await executeAndRecordCode(req.user!.id, req.body);
  sendSuccess(res, execution, "Execution completed.");
});

export const listLanguages = asyncHandler(async (_req: Request, res: Response) => {
  const languages = await getSupportedLanguages();
  sendSuccess(res, { languages }, "Supported languages retrieved.");
});

export const getHistory = asyncHandler(async (req: Request, res: Response) => {
  const result = await getExecutionHistoryService(
    req.user!.id,
    req.query as unknown as {
      status?: ExecutionStatus;
      language?: "python" | "javascript" | "typescript" | "java" | "c" | "cpp";
      projectId?: string;
      page: number;
      limit: number;
    }
  );
  sendSuccess(res, result, "Execution history retrieved.");
});

export const getExecutionById = asyncHandler(async (req: Request, res: Response) => {
  const execution = await getExecutionByIdService(req.user!.id, String(req.params.id));
  sendSuccess(res, execution, "Execution record retrieved.");
});
