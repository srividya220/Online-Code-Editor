import request from "supertest";
import type { Express } from "express";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { User } from "../src/models/User";
import {
  clearTestDatabase,
  setupTestEnvironment,
  teardownTestEnvironment
} from "./helpers/testApp";

describe("Authentication & Profile API", () => {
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

  it("registers a new user, hashes password, and ignores any admin role injection", async () => {
    const res = await request(app).post("/api/auth/register").send({
      name: "Alice Coder",
      email: "alice@example.com",
      password: "StrongPassword1!",
      role: "admin" // attempt privilege escalation
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeTruthy();
    expect(res.body.data.user.email).toBe("alice@example.com");
    expect(res.body.data.user.role).toBe("user");
    expect(res.body.data.user.password).toBeUndefined();

    const stored = await User.findOne({ email: "alice@example.com" }).select("+password");
    expect(stored).not.toBeNull();
    expect(stored!.password).not.toBe("StrongPassword1!");
    expect(stored!.password.startsWith("$2")).toBe(true);
  });

  it("rejects duplicate email registration", async () => {
    await request(app).post("/api/auth/register").send({
      name: "Alice",
      email: "alice@example.com",
      password: "Password123!"
    });

    const dup = await request(app).post("/api/auth/register").send({
      name: "Alice Two",
      email: "ALICE@example.com",
      password: "Password123!"
    });

    expect(dup.status).toBe(409);
    expect(dup.body.success).toBe(false);
    expect(dup.body.code).toBe("EMAIL_ALREADY_EXISTS");
  });

  it("logs in with valid credentials and rejects wrong password", async () => {
    await request(app).post("/api/auth/register").send({
      name: "Bob",
      email: "bob@example.com",
      password: "CorrectPassword!"
    });

    const bad = await request(app).post("/api/auth/login").send({
      email: "bob@example.com",
      password: "WrongPassword!"
    });
    expect(bad.status).toBe(401);

    const good = await request(app).post("/api/auth/login").send({
      email: "bob@example.com",
      password: "CorrectPassword!"
    });
    expect(good.status).toBe(200);
    expect(good.body.data.token).toBeTruthy();
    expect(good.body.data.user.password).toBeUndefined();
  });

  it("protects /api/auth/me and updates user profile preferences", async () => {
    const unauth = await request(app).get("/api/auth/me");
    expect(unauth.status).toBe(401);

    const reg = await request(app).post("/api/auth/register").send({
      name: "Carol",
      email: "carol@example.com",
      password: "Password123!"
    });
    const token = reg.body.data.token;

    const meRes = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${token}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.user.email).toBe("carol@example.com");

    const updateRes = await request(app)
      .put("/api/users/profile")
      .set("Authorization", `Bearer ${token}`)
      .send({
        name: "Carol Updated",
        preferences: {
          theme: "dark",
          editorFontSize: 16,
          autocomplete: false,
          preferredLanguage: "typescript"
        }
      });

    expect(updateRes.status).toBe(200);
    expect(updateRes.body.data.user.name).toBe("Carol Updated");
    expect(updateRes.body.data.user.preferences.theme).toBe("dark");
    expect(updateRes.body.data.user.preferences.editorFontSize).toBe(16);
    expect(updateRes.body.data.user.preferences.preferredLanguage).toBe("typescript");
  });

  it("sanitizes NoSQL operator keys in login body", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: { $ne: "" }, password: { $ne: "" } });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });
});
