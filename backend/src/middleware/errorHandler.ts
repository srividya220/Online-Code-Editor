import type { NextFunction, Request, Response } from "express";
import mongoose from "mongoose";
import { ZodError } from "zod";
import { isProduction } from "../config/env";
import type { ApiErrorDetail } from "../types";
import { AppError } from "../utils/AppError";

export function notFoundHandler(req: Request, _res: Response, next: NextFunction): void {
  next(
    new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404, "NOT_FOUND")
  );
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  let statusCode = 500;
  let message = "An unexpected server error occurred.";
  let code = "INTERNAL_ERROR";
  let errors: ApiErrorDetail[] | undefined;

  if (err instanceof AppError) {
    statusCode = err.statusCode;
    message = err.message;
    code = err.code;
    errors = err.errors;
  } else if (err instanceof ZodError) {
    statusCode = 400;
    code = "VALIDATION_ERROR";
    message = err.issues[0]?.message || "Request validation failed.";
    errors = err.issues.map((issue) => ({
      field: issue.path.join("."),
      message: issue.message
    }));
  } else if (err instanceof mongoose.Error.CastError) {
    statusCode = 400;
    code = "INVALID_ID";
    message = `Invalid identifier provided for field "${err.path}".`;
  } else if (err instanceof mongoose.Error.ValidationError) {
    statusCode = 400;
    code = "VALIDATION_ERROR";
    errors = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message
    }));
    message = errors[0]?.message || "Database validation failed.";
  } else if (
    typeof err === "object" &&
    err !== null &&
    "code" in err &&
    (err as { code?: number }).code === 11000
  ) {
    statusCode = 409;
    code = "DUPLICATE_KEY";
    const keyValue = (err as { keyValue?: Record<string, unknown> }).keyValue;
    const field = keyValue ? Object.keys(keyValue)[0] : "field";
    message = `A record with this ${field} already exists.`;
  } else if (
    err instanceof SyntaxError &&
    "status" in err &&
    (err as { status?: number }).status === 400
  ) {
    statusCode = 400;
    code = "INVALID_JSON";
    message = "Malformed JSON in request body.";
  } else if (err instanceof Error) {
    if (!isProduction) {
      message = err.message;
    }
  }

  if (statusCode >= 500 && process.env.NODE_ENV !== "test") {
    console.error("[error]", err);
  }

  res.status(statusCode).json({
    success: false,
    message,
    code,
    ...(errors ? { errors } : {}),
    ...(!isProduction && statusCode >= 500 && err instanceof Error
      ? { stack: err.stack }
      : {})
  });
}
