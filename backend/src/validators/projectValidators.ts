import { z } from "zod";
import { SUPPORTED_LANGUAGES } from "../config/languages";

export const objectIdSchema = z
  .string()
  .regex(/^[a-fA-F0-9]{24}$/, "Invalid resource ID.");

export const idParamSchema = z.object({
  id: objectIdSchema
});

export const createProjectSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Project name is required.")
    .max(100, "Project name cannot exceed 100 characters."),
  description: z
    .string()
    .trim()
    .max(500, "Description cannot exceed 500 characters.")
    .optional()
    .default(""),
  folder: z
    .string()
    .trim()
    .min(1)
    .max(60, "Folder name cannot exceed 60 characters.")
    .optional()
    .default("Personal"),
  language: z.enum(SUPPORTED_LANGUAGES).default("python"),
  code: z.string().max(120000, "Source code exceeds maximum size.").optional()
});

export const updateProjectSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Project name cannot be empty.")
      .max(100, "Project name cannot exceed 100 characters.")
      .optional(),
    description: z
      .string()
      .trim()
      .max(500, "Description cannot exceed 500 characters.")
      .optional(),
    folder: z
      .string()
      .trim()
      .min(1)
      .max(60, "Folder name cannot exceed 60 characters.")
      .optional(),
    language: z.enum(SUPPORTED_LANGUAGES).optional()
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "Provide at least one field to update."
  });

export const listProjectsQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  language: z.enum(SUPPORTED_LANGUAGES).optional(),
  folder: z.string().trim().max(60).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50)
});
