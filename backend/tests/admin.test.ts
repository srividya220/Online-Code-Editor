import request from "supertest";
import type { Express } from "express";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { User } from "../src/models/User";
import {
  clearTestDatabase,
  registerTestUser,
  setupTestEnvironment,
  teardownTestEnvironment
} from "./helpers/testApp";

describe("Admin Authorization & Management API", () => {
  let app: Express;

  beforeAll(async () => {
    app = await setupTestEnvironment();
  });

  beforeEach(async () => {
    await clearTestDatabase();
  });

  afterAll(async () => {
    await teardownTestEnvironment();
  });

  it("blocks regular users from all /api/admin endpoints", async () => {
    const { token } = await registerTestUser(app, { email: "regular@example.com" });

    expect(
      (
        await request(app)
          .get("/api/admin/dashboard")
          .set("Authorization", `Bearer ${token}`)
      ).status
    ).toBe(403);

    expect(
      (
        await request(app)
          .get("/api/admin/users")
          .set("Authorization", `Bearer ${token}`)
      ).status
    ).toBe(403);
  });

  it("allows admins to view dashboard, inspect users, and deactivate accounts", async () => {
    // Provision admin directly in DB (simulating protected seed script)
    await User.create({
      name: "Admin User",
      email: "admin@example.com",
      password: "AdminPassword123!",
      role: "admin",
      isActive: true
    });

    const adminLogin = await request(app).post("/api/auth/login").send({
      email: "admin@example.com",
      password: "AdminPassword123!"
    });
    const adminToken = adminLogin.body.data.token;
    const adminId = adminLogin.body.data.user.id;

    const regular = await registerTestUser(app, {
      name: "Regular User",
      email: "user@example.com"
    });

    // Dashboard metrics
    const dash = await request(app)
      .get("/api/admin/dashboard")
      .set("Authorization", `Bearer ${adminToken}`);
    expect(dash.status).toBe(200);
    expect(dash.body.data.stats.totalUsers).toBe(2);

    // List users
    const users = await request(app)
      .get("/api/admin/users?search=Regular")
      .set("Authorization", `Bearer ${adminToken}`);
    expect(users.status).toBe(200);
    expect(users.body.data.items).toHaveLength(1);

    // User details
    const details = await request(app)
      .get(`/api/admin/users/${regular.user.id}`)
      .set("Authorization", `Bearer ${adminToken}`);
    expect(details.status).toBe(200);
    expect(details.body.data.user.email).toBe("user@example.com");

    // Admin cannot deactivate themselves
    const selfDeactivate = await request(app)
      .patch(`/api/admin/users/${adminId}/status`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ isActive: false });
    expect(selfDeactivate.status).toBe(400);

    // Deactivate regular user
    const deactivate = await request(app)
      .patch(`/api/admin/users/${regular.user.id}/status`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ isActive: false });
    expect(deactivate.status).toBe(200);
    expect(deactivate.body.data.user.isActive).toBe(false);

    // Deactivated user's existing JWT is immediately rejected
    const blocked = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${regular.token}`);
    expect(blocked.status).toBe(403);
    expect(blocked.body.code).toBe("ACCOUNT_DEACTIVATED");
  });
});
