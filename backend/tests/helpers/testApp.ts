import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import request from "supertest";
import type { Express } from "express";

let mongoServer: MongoMemoryServer | null = null;
let appInstance: Express | null = null;

export async function setupTestEnvironment(): Promise<Express> {
  process.env.NODE_ENV = "test";
  process.env.JWT_SECRET = "test-jwt-secret-key-that-is-at-least-32-chars-long";
  process.env.DB_NAME = "online_code_editor_test";
  process.env.FRONTEND_URL = "http://localhost:5173";

  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  process.env.MONGODB_URI = uri;

  const { connectDatabase } = await import("../../src/config/database");
  await connectDatabase(uri);

  const { createApp } = await import("../../src/app");
  appInstance = createApp();
  return appInstance;
}

export async function clearTestDatabase(): Promise<void> {
  const collections = mongoose.connection.collections;
  for (const key of Object.keys(collections)) {
    await collections[key].deleteMany({});
  }
}

export async function teardownTestEnvironment(): Promise<void> {
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
    mongoServer = null;
  }
}

export async function registerTestUser(
  app: Express,
  overrides?: { name?: string; email?: string; password?: string }
) {
  const email = overrides?.email || `user-${Date.now()}-${Math.random().toString(36).slice(2)}@example.com`;
  const res = await request(app)
    .post("/api/auth/register")
    .send({
      name: overrides?.name || "Test Developer",
      email,
      password: overrides?.password || "Password123!"
    });

  return {
    token: res.body.data.token as string,
    user: res.body.data.user as { id: string; email: string; role: string; name: string }
  };
}
