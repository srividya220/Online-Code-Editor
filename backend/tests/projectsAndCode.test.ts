import request from "supertest";
import type { Express } from "express";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  clearTestDatabase,
  registerTestUser,
  setupTestEnvironment,
  teardownTestEnvironment
} from "./helpers/testApp";

describe("Projects & Code Files CRUD API", () => {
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

  it("performs full project and multi-file CRUD with cascade delete", async () => {
    const { token } = await registerTestUser(app, { email: "owner@example.com" });

    // Create project
    const createRes = await request(app)
      .post("/api/projects")
      .set("Authorization", `Bearer ${token}`)
      .send({
        name: "Algo Practice",
        language: "python",
        folder: "Algorithms",
        code: "print('hi')"
      });

    expect(createRes.status).toBe(201);
    const projectId = createRes.body.data.id;
    expect(createRes.body.data.files).toHaveLength(1);

    // List & search
    const listRes = await request(app)
      .get("/api/projects?search=Algo")
      .set("Authorization", `Bearer ${token}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.items).toHaveLength(1);

    // Create additional code file in project
    const fileRes = await request(app)
      .post("/api/code")
      .set("Authorization", `Bearer ${token}`)
      .send({
        projectId,
        name: "utils.py",
        language: "python",
        content: "def add(a, b):\n    return a + b\n"
      });
    expect(fileRes.status).toBe(201);
    const fileId = fileRes.body.data.id;

    // Duplicate filename rejected
    const dupFile = await request(app)
      .post("/api/code")
      .set("Authorization", `Bearer ${token}`)
      .send({
        projectId,
        name: "utils.py",
        language: "python",
        content: "# dup"
      });
    expect(dupFile.status).toBe(409);

    // Update code file
    const updateFile = await request(app)
      .put(`/api/code/${fileId}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ content: "def add(a, b):\n    return a + b + 0\n" });
    expect(updateFile.status).toBe(200);
    expect(updateFile.body.data.content).toContain("+ 0");

    // Update project metadata
    const updateProj = await request(app)
      .put(`/api/projects/${projectId}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ name: "Algo Suite", folder: "Study" });
    expect(updateProj.status).toBe(200);
    expect(updateProj.body.data.name).toBe("Algo Suite");

    // Delete project cascades code files
    const delProj = await request(app)
      .delete(`/api/projects/${projectId}`)
      .set("Authorization", `Bearer ${token}`);
    expect(delProj.status).toBe(200);

    const remainingFiles = await request(app)
      .get("/api/code")
      .set("Authorization", `Bearer ${token}`);
    expect(remainingFiles.body.data.items).toHaveLength(0);
  });

  it("enforces strict ownership isolation between users", async () => {
    const userA = await registerTestUser(app, { email: "usera@example.com" });
    const userB = await registerTestUser(app, { email: "userb@example.com" });

    const created = await request(app)
      .post("/api/projects")
      .set("Authorization", `Bearer ${userA.token}`)
      .send({ name: "Private A", language: "javascript" });

    const projectId = created.body.data.id;
    const fileId = created.body.data.files[0].id;

    // User B cannot read, update, or delete User A's project or file
    expect(
      (
        await request(app)
          .get(`/api/projects/${projectId}`)
          .set("Authorization", `Bearer ${userB.token}`)
      ).status
    ).toBe(404);

    expect(
      (
        await request(app)
          .put(`/api/projects/${projectId}`)
          .set("Authorization", `Bearer ${userB.token}`)
          .send({ name: "Hacked" })
      ).status
    ).toBe(404);

    expect(
      (
        await request(app)
          .delete(`/api/projects/${projectId}`)
          .set("Authorization", `Bearer ${userB.token}`)
      ).status
    ).toBe(404);

    expect(
      (
        await request(app)
          .get(`/api/code/${fileId}`)
          .set("Authorization", `Bearer ${userB.token}`)
      ).status
    ).toBe(404);
  });
});
