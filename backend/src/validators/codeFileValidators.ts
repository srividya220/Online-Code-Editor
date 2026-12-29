import { z } from "zod";
import { SUPPORTED_LANGUAGES } from "../config/languages";
import { SIZE_LIMITS } from "../utils/truncate";
import { objectIdSchema } from "./projectValidators";

const safeContentSchema = z
  .string()
  .refine(
    (val) => Buffer.byteLength(val, "utf8") <= SIZE_LIMITS.SOURCE_CODE_BYTES,
    `Source code cannot exceed ${SIZE_LIMITS.SOURCE_CODE_BYTES / 1024} KB.`
  );

export const createCodeFileSchema = z.object({
  projectId: objectIdSchema,
  name: z
    .string()
    .trim()
    .min(1, "File name is required.")
    .max(120, "File name cannot exceed 120 characters.")
    .refine(
      (name) => !/[\\/]/.test(name) && !name.includes(".."),
      "File name cannot contain path separators."
    ),
  language: z.enum(SUPPORTED_LANGUAGES),
  content: safeContentSchema.default(""),
  isEntry: z.boolean().optional().default(false)
});

export const updateCodeFileSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "File name cannot be empty.")
      .max(120, "File name cannot exceed 120 characters.")
      .refine(
        (name) => !/[\\/]/.test(name) && !name.includes(".."),
        "File name cannot contain path separators."
      )
      .optional(),
    language: z.enum(SUPPORTED_LANGUAGES).optional(),
    content: safeContentSchema.optional(),
    isEntry: z.boolean().optional()
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "Provide at least one field to update."
  });

export const listCodeFilesQuerySchema = z.object({
  projectId: objectIdSchema.optional(),
  language: z.enum(SUPPORTED_LANGUAGES).optional()
});
