import type { NextFunction, Request, Response } from "express";
import type { AnyZodObject, ZodSchema } from "zod";
import { AppError } from "../utils/AppError";

interface ValidationSchemas {
  body?: ZodSchema;
  query?: ZodSchema;
  params?: AnyZodObject;
}

export function validateRequest(schemas: ValidationSchemas) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    try {
      if (schemas.params) {
        const result = schemas.params.safeParse(req.params);
        if (!result.success) {
          return next(
            new AppError(
              result.error.issues[0]?.message || "Invalid route parameters.",
              400,
              "VALIDATION_ERROR",
              result.error.issues.map((i) => ({
                field: i.path.join("."),
                message: i.message
              }))
            )
          );
        }
        req.params = result.data;
      }

      if (schemas.query) {
        const result = schemas.query.safeParse(req.query);
        if (!result.success) {
          return next(
            new AppError(
              result.error.issues[0]?.message || "Invalid query parameters.",
              400,
              "VALIDATION_ERROR",
              result.error.issues.map((i) => ({
                field: i.path.join("."),
                message: i.message
              }))
            )
          );
        }
        req.query = result.data;
      }

      if (schemas.body) {
        const result = schemas.body.safeParse(req.body);
        if (!result.success) {
          return next(
            new AppError(
              result.error.issues[0]?.message || "Invalid request body.",
              400,
              "VALIDATION_ERROR",
              result.error.issues.map((i) => ({
                field: i.path.join("."),
                message: i.message
              }))
            )
          );
        }
        req.body = result.data;
      }

      next();
    } catch (err) {
      next(err);
    }
  };
}
