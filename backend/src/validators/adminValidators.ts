import { z } from "zod";
import { SUPPORTED_LANGUAGES } from "../config/languages";

export const adminUsersQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  role: z.enum(["user", "admin"]).optional(),
  status: z.enum(["active", "inactive"]).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20)
});

export const updateUserStatusSchema = z.object({
  isActive: z.boolean({
    required_error: "isActive boolean value is required."
  })
});

export const adminExecutionsQuerySchema = z.object({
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
  userId: z
    .string()
    .regex(/^[a-fA-F0-9]{24}$/, "Invalid user ID.")
    .optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(30)
});
