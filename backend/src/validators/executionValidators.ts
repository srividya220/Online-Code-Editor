import { z } from "zod";
import { SUPPORTED_LANGUAGES } from "../config/languages";
import { SIZE_LIMITS } from "../utils/truncate";
import { objectIdSchema } from "./projectValidators";

export const runExecutionSchema = z.object({
  language: z.enum(SUPPORTED_LANGUAGES),
  code: z
    .string()
    .min(1, "Source code cannot be empty.")
    .refine(
      (val) => Buffer.byteLength(val, "utf8") <= SIZE_LIMITS.SOURCE_CODE_BYTES,
      `Source code cannot exceed ${SIZE_LIMITS.SOURCE_CODE_BYTES / 1024} KB.`
    ),
  stdin: z
    .string()
    .optional()
    .default("")
    .refine(
      (val) => Buffer.byteLength(val, "utf8") <= SIZE_LIMITS.STDIN_BYTES,
      `Standard input cannot exceed ${SIZE_LIMITS.STDIN_BYTES / 1024} KB.`
    ),
  projectId: objectIdSchema.optional().nullable(),
  codeFileId: objectIdSchema.optional().nullable(),
  projectName: z.string().trim().max(120).optional()
});

export const executionHistoryQuerySchema = z.object({
  status: z
    .enum([
      "Success",
      "Runtime error",
      "Compilation error",
      "Time Limit Exceeded",
      "System error",
      "Queued"
    ])
    .optional(),
  language: z.enum(SUPPORTED_LANGUAGES).optional(),
  projectId: objectIdSchema.optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50)
});
