import axios from "axios";
import request from "supertest";
import type { Express } from "express";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import {
  clearTestDatabase,
  registerTestUser,
  setupTestEnvironment,
  teardownTestEnvironment
} from "./helpers/testApp";

const b64 = (s: string) => Buffer.from(s, "utf8").toString("base64");

describe("Code Execution & History API", () => {
  let app: Express;
  let env: typeof import("../src/config/env").env;
  let clearJudge0LanguageCache: () => void;

  beforeAll(async () => {
    app = await setupTestEnvironment();
    const envMod = await import("../src/config/env");
    const judge0Mod = await import("../src/services/judge0Service");
    env = envMod.env;
    clearJudge0LanguageCache = judge0Mod.clearJudge0LanguageCache;
  });

  beforeEach(async () => {
    await clearTestDatabase();
    clearJudge0LanguageCache();
    vi.restoreAllMocks();
  });

  afterAll(async () => {
    await teardownTestEnvironment();
  });

  it("returns 503 when Judge0 is not configured (never executes locally)", async () => {
    const prevUrl = env.JUDGE0_API_URL;
    env.JUDGE0_API_URL = "";

    const { token } = await registerTestUser(app);
    const res = await request(app)
      .post("/api/executions/run")
      .set("Authorization", `Bearer ${token}`)
      .send({ language: "javascript", code: "console.log(1 + 1)" });

    env.JUDGE0_API_URL = prevUrl;
    expect(res.status).toBe(503);
    expect(res.body.code).toBe("EXECUTION_SERVICE_NOT_CONFIGURED");
  });

  it("executes code via Judge0, records history, and handles compilation errors", async () => {
    env.JUDGE0_API_URL = "https://mock-judge0.example.com";
    env.JUDGE0_API_KEY = "mock-key";

    const mockGet = vi.fn().mockResolvedValue({
      data: [
        { id: 71, name: "Python (3.11.2)" },
        { id: 54, name: "C++ (GCC 12.2.0)" }
      ]
    });
    const mockPost = vi
      .fn()
      .mockResolvedValueOnce({
        data: {
          status: { id: 3, description: "Accepted" },
          stdout: b64("Hello, Alice!\n"),
          stderr: null,
          compile_output: null,
          time: "0.025",
          memory: 9120
        }
      })
      .mockResolvedValueOnce({
        data: {
          status: { id: 6, description: "Compilation Error" },
          stdout: null,
          stderr: null,
          compile_output: b64("main.cpp: error: expected ';'"),
          time: null,
          memory: null
        }
      });

    vi.spyOn(axios, "create").mockReturnValue({
      get: mockGet,
      post: mockPost
    } as unknown as ReturnType<typeof axios.create>);

    const userA = await registerTestUser(app, { email: "runner@example.com" });
    const userB = await registerTestUser(app, { email: "other@example.com" });

    // Successful Python run
    const run1 = await request(app)
      .post("/api/executions/run")
      .set("Authorization", `Bearer ${userA.token}`)
      .send({
        language: "python",
        code: "name = input()\nprint(f'Hello, {name}!')",
        stdin: "Alice\n",
        projectName: "Greeter"
      });

    expect(run1.status).toBe(200);
    expect(run1.body.data.status).toBe("Success");
    expect(run1.body.data.stdout).toBe("Hello, Alice!\n");
    expect(run1.body.data.languageId).toBe(71);
    expect(run1.body.data.memoryKb).toBe(9120);

    // Compilation error C++ run
    const run2 = await request(app)
      .post("/api/executions/run")
      .set("Authorization", `Bearer ${userA.token}`)
      .send({
        language: "cpp",
        code: "int main() { return 0 }",
        projectName: "Broken"
      });

    expect(run2.status).toBe(200);
    expect(run2.body.data.status).toBe("Compilation error");
    expect(run2.body.data.compile_output).toContain("expected ';'");

    // History list & filter
    const histAll = await request(app)
      .get("/api/executions/history")
      .set("Authorization", `Bearer ${userA.token}`);
    expect(histAll.status).toBe(200);
    expect(histAll.body.data.items).toHaveLength(2);

    const histErr = await request(app)
      .get("/api/executions/history?status=Compilation%20error")
      .set("Authorization", `Bearer ${userA.token}`);
    expect(histErr.body.data.items).toHaveLength(1);

    // Ownership isolation on execution details
    const execId = run1.body.data.id;
    const otherRes = await request(app)
      .get(`/api/executions/${execId}`)
      .set("Authorization", `Bearer ${userB.token}`);
    expect(otherRes.status).toBe(404);
  });
});
