import dotenv from "dotenv";

dotenv.config();

const parseOrigins = (raw: string | undefined): string[] => {
  if (!raw) return ["http://localhost:5173"];
  return raw
    .split(",")
    .map((origin) => origin.trim().replace(/\/+$/, ""))
    .filter(Boolean);
};

const parseNumber = (raw: string | undefined, fallback: number): number => {
  const num = Number(raw);
  return Number.isFinite(num) && num > 0 ? num : fallback;
};

export const env = {
  NODE_ENV: process.env.NODE_ENV || "development",
  PORT: parseNumber(process.env.PORT, 5000),
  MONGODB_URI: process.env.MONGODB_URI || "",
  DB_NAME: process.env.DB_NAME || "online_code_editor",
  JWT_SECRET: process.env.JWT_SECRET || "",
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || "7d",
  GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID || "",
  JUDGE0_API_URL: (process.env.JUDGE0_API_URL || "").trim().replace(/\/+$/, ""),
  JUDGE0_API_KEY: (process.env.JUDGE0_API_KEY || "").trim(),
  JUDGE0_API_HOST: (process.env.JUDGE0_API_HOST || "").trim(),
  JUDGE0_CPU_TIME_LIMIT: parseNumber(process.env.JUDGE0_CPU_TIME_LIMIT, 5),
  JUDGE0_WALL_TIME_LIMIT: parseNumber(process.env.JUDGE0_WALL_TIME_LIMIT, 10),
  JUDGE0_MEMORY_LIMIT_KB: parseNumber(process.env.JUDGE0_MEMORY_LIMIT_KB, 128000),
  JUDGE0_REQUEST_TIMEOUT_MS: parseNumber(process.env.JUDGE0_REQUEST_TIMEOUT_MS, 20000),
  FRONTEND_URLS: parseOrigins(process.env.FRONTEND_URL),
  EXECUTION_RETENTION_DAYS: parseNumber(process.env.EXECUTION_RETENTION_DAYS, 90),
  ADMIN_NAME: process.env.ADMIN_NAME || "System Admin",
  ADMIN_EMAIL: process.env.ADMIN_EMAIL || "",
  ADMIN_PASSWORD: process.env.ADMIN_PASSWORD || ""
};

export function validateRuntimeEnv(): void {
  const missing: string[] = [];

  if (!env.MONGODB_URI) {
    missing.push("MONGODB_URI");
  }
  if (!env.JWT_SECRET) {
    missing.push("JWT_SECRET");
  } else if (env.NODE_ENV === "production" && env.JWT_SECRET.length < 32) {
    throw new Error("JWT_SECRET must be at least 32 characters long in production.");
  }

  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missing.join(", ")}. Check backend/.env.example.`
    );
  }
}

export const isProduction = env.NODE_ENV === "production";
export const isTest = env.NODE_ENV === "test";
