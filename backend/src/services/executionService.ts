import type { SupportedLanguage } from "../config/languages";
import { CodeFile } from "../models/CodeFile";
import { Execution, type IExecution } from "../models/Execution";
import { Project } from "../models/Project";
import type { ExecutionStatus } from "../types";
import { AppError } from "../utils/AppError";
import { SIZE_LIMITS, truncateByBytes } from "../utils/truncate";
import { runWithJudge0 } from "./judge0Service";

function formatExecution(exec: IExecution) {
  return {
    id: exec._id.toString(),
    executionId: exec._id.toString(),
    userId: exec.user.toString(),
    projectId: exec.project ? exec.project.toString() : null,
    codeFileId: exec.codeFile ? exec.codeFile.toString() : null,
    projectName: exec.projectName,
    language: exec.language,
    languageId: exec.judge0LanguageId,
    languageName: exec.languageName,
    sourceCode: exec.sourceCode,
    stdin: exec.stdin,
    status: exec.status,
    statusId: exec.judge0StatusId,
    statusDescription: exec.judge0StatusDescription,
    stdout: exec.stdout,
    stderr: exec.stderr,
    compile_output: exec.compileOutput,
    errorDetails: exec.errorDetails,
    executionTime: exec.executionTime,
    time: exec.executionTime !== null ? `${exec.executionTime.toFixed(3)}s` : "—",
    memoryKb: exec.memoryKb,
    memory: exec.memoryKb !== null ? `${exec.memoryKb} KB` : "—",
    createdAt: exec.createdAt
  };
}

export async function executeAndRecordCode(
  userId: string,
  input: {
    language: SupportedLanguage;
    code: string;
    stdin?: string;
    projectId?: string | null;
    codeFileId?: string | null;
    projectName?: string;
  }
) {
  let resolvedProjectId: string | null = null;
  let resolvedCodeFileId: string | null = null;
  let resolvedProjectName = input.projectName || "Quick run";

  if (input.projectId) {
    const project = await Project.findOne({ _id: input.projectId, owner: userId }).select(
      "_id name"
    );
    if (!project) {
      throw new AppError("Project not found.", 404, "PROJECT_NOT_FOUND");
    }
    resolvedProjectId = project._id.toString();
    resolvedProjectName = input.projectName || project.name;
  }

  if (input.codeFileId) {
    const codeFile = await CodeFile.findOne({
      _id: input.codeFileId,
      owner: userId
    }).select("_id name project");
    if (!codeFile) {
      throw new AppError("Code file not found.", 404, "CODE_FILE_NOT_FOUND");
    }
    resolvedCodeFileId = codeFile._id.toString();
    if (!resolvedProjectId) {
      resolvedProjectId = codeFile.project.toString();
    }
    if (!input.projectName) {
      resolvedProjectName = codeFile.name;
    }
  }

  const stdin = input.stdin || "";

  let result;
  try {
    result = await runWithJudge0({
      language: input.language,
      code: input.code,
      stdin
    });
  } catch (err) {
    // Only persist failed attempts when Judge0 is configured but errored/timed out
    if (err instanceof AppError && err.code !== "EXECUTION_SERVICE_NOT_CONFIGURED") {
      await Execution.create({
        user: userId,
        project: resolvedProjectId,
        codeFile: resolvedCodeFileId,
        projectName: resolvedProjectName,
        language: input.language,
        sourceCode: truncateByBytes(input.code, SIZE_LIMITS.SOURCE_CODE_BYTES),
        stdin: truncateByBytes(stdin, SIZE_LIMITS.STDIN_BYTES),
        status: err.code === "EXECUTION_TIMEOUT" ? "Time Limit Exceeded" : "System error",
        judge0StatusDescription: err.code,
        errorDetails: truncateByBytes(err.message, SIZE_LIMITS.OUTPUT_BYTES)
      });
    }
    throw err;
  }

  const record = await Execution.create({
    user: userId,
    project: resolvedProjectId,
    codeFile: resolvedCodeFileId,
    projectName: resolvedProjectName,
    language: input.language,
    judge0LanguageId: result.languageId,
    languageName: result.languageName,
    sourceCode: truncateByBytes(input.code, SIZE_LIMITS.SOURCE_CODE_BYTES),
    stdin: truncateByBytes(stdin, SIZE_LIMITS.STDIN_BYTES),
    status: result.status,
    judge0StatusId: result.statusId,
    judge0StatusDescription: result.statusDescription,
    stdout: truncateByBytes(result.stdout, SIZE_LIMITS.OUTPUT_BYTES),
    stderr: truncateByBytes(result.stderr, SIZE_LIMITS.OUTPUT_BYTES),
    compileOutput: truncateByBytes(result.compileOutput, SIZE_LIMITS.OUTPUT_BYTES),
    errorDetails: truncateByBytes(result.errorDetails, SIZE_LIMITS.OUTPUT_BYTES),
    executionTime: result.executionTime,
    memoryKb: result.memoryKb
  });

  return formatExecution(record);
}

export async function getExecutionHistory(
  userId: string,
  query: {
    status?: ExecutionStatus;
    language?: SupportedLanguage;
    projectId?: string;
    page: number;
    limit: number;
  }
) {
  const filter: Record<string, unknown> = { user: userId };
  if (query.status) filter.status = query.status;
  if (query.language) filter.language = query.language;
  if (query.projectId) filter.project = query.projectId;

  const skip = (query.page - 1) * query.limit;
  const [items, total] = await Promise.all([
    Execution.find(filter).sort({ createdAt: -1 }).skip(skip).limit(query.limit),
    Execution.countDocuments(filter)
  ]);

  return {
    items: items.map(formatExecution),
    pagination: {
      total,
      page: query.page,
      limit: query.limit,
      pages: Math.ceil(total / query.limit) || 1
    }
  };
}

export async function getExecutionById(userId: string, executionId: string) {
  const exec = await Execution.findOne({ _id: executionId, user: userId });
  if (!exec) {
    throw new AppError("Execution record not found.", 404, "EXECUTION_NOT_FOUND");
  }
  return formatExecution(exec);
}
