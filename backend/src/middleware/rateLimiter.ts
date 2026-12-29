import rateLimit from "express-rate-limit";
import { isTest } from "../config/env";

const createLimiter = (options: {
  windowMs: number;
  max: number;
  message: string;
}) =>
  rateLimit({
    windowMs: options.windowMs,
    max: options.max,
    standardHeaders: true,
    legacyHeaders: false,
    skip: () => isTest,
    message: {
      success: false,
      message: options.message,
      code: "RATE_LIMIT_EXCEEDED"
    }
  });

export const generalLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  max: 300,
  message: "Too many requests. Please try again later."
});

export const authLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  max: 25,
  message: "Too many authentication attempts. Please try again in 15 minutes."
});

export const executionLimiter = createLimiter({
  windowMs: 60 * 1000,
  max: 30,
  message: "Too many code execution requests. Please wait a moment before running again."
});
