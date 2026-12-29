import cors from "cors";
import express, { type Express } from "express";
import helmet from "helmet";
import morgan from "morgan";
import { env, isProduction, isTest } from "./config/env";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler";
import { generalLimiter } from "./middleware/rateLimiter";
import { sanitizeInput } from "./middleware/sanitize";
import apiRoutes from "./routes";

export function createApp(): Express {
  const app = express();

  app.set("trust proxy", 1);

  // Secure HTTP headers
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: "cross-origin" }
    })
  );

  // Strict CORS configuration allowing configured frontend origins
  app.use(
    cors({
      origin(origin, callback) {
        // Allow server-to-server / curl / test clients with no Origin header
        if (!origin) return callback(null, true);
        const normalized = origin.replace(/\/+$/, "");
        if (env.FRONTEND_URLS.includes(normalized)) {
          return callback(null, true);
        }
        return callback(new Error(`Origin ${origin} is not allowed by CORS policy.`));
      },
      credentials: true,
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization"]
    })
  );

  if (!isTest) {
    app.use(morgan(isProduction ? "combined" : "dev"));
  }

  // Body parsing with conservative limits
  app.use(express.json({ limit: "256kb" }));
  app.use(express.urlencoded({ extended: false, limit: "64kb" }));

  // Strip null bytes & MongoDB operator keys
  app.use(sanitizeInput);

  // Rate limiting on API routes
  app.use("/api", generalLimiter);

  // Root info route
  app.get("/", (_req, res) => {
    res.json({
      success: true,
      message: "CodeSpace Online Code Editor API",
      health: "/api/health"
    });
  });

  // REST API routes
  app.use("/api", apiRoutes);

  // 404 & centralized error handling
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

export default createApp;
