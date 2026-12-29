import jwt, { type SignOptions } from "jsonwebtoken";
import { env } from "../config/env";
import { UserRole } from "../types";
import { AppError } from "./AppError";

export interface JwtPayload {
  sub: string;
  role: UserRole;
  email: string;
  iat?: number;
  exp?: number;
  iss?: string;
}

const JWT_ISSUER = "codespace-api";

export function signAccessToken(payload: {
  id: string;
  role: UserRole;
  email: string;
}): string {
  if (!env.JWT_SECRET) {
    throw new AppError("JWT secret is not configured.", 500, "AUTH_CONFIG_ERROR");
  }

  return jwt.sign(
    { sub: payload.id, role: payload.role, email: payload.email },
    env.JWT_SECRET,
    {
      expiresIn: env.JWT_EXPIRES_IN as SignOptions["expiresIn"],
      issuer: JWT_ISSUER
    }
  );
}

export function verifyAccessToken(token: string): JwtPayload {
  if (!env.JWT_SECRET) {
    throw new AppError("JWT secret is not configured.", 500, "AUTH_CONFIG_ERROR");
  }

  const decoded = jwt.verify(token, env.JWT_SECRET, {
    issuer: JWT_ISSUER
  });

  if (typeof decoded === "string" || !decoded.sub) {
    throw new AppError("Invalid authentication token.", 401, "INVALID_TOKEN");
  }

  return decoded as JwtPayload;
}
