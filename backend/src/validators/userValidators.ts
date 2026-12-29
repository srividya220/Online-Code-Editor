import { z } from "zod";
import { SUPPORTED_LANGUAGES } from "../config/languages";

export const updateProfileSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Name must be at least 2 characters.")
      .max(80, "Name cannot exceed 80 characters.")
      .optional(),
    preferences: z
      .object({
        theme: z.enum(["light", "dark"]).optional(),
        autocomplete: z.boolean().optional(),
        editorFontSize: z.number().int().min(10).max(28).optional(),
        preferredLanguage: z.enum(SUPPORTED_LANGUAGES).optional()
      })
      .optional()
  })
  .refine((data) => data.name !== undefined || data.preferences !== undefined, {
    message: "Provide at least one profile field to update."
  });
