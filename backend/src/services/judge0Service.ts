import axios, { type AxiosInstance } from "axios";
import { env } from "../config/env";
import {
  LANGUAGE_CONFIGS,
  SUPPORTED_LANGUAGES,
  type SupportedLanguage
} from "../config/languages";
import type { ExecutionStatus } from "../types";
import { AppError } from "../utils/AppError";

interface Judge0LanguageItem {
  id: number;
  name: string;
}

interface Judge0SubmissionResponse {
  token?: string;
  stdout?: string | null;
  stderr?: string | null;
  compile_output?: string | null;
  message?: string | null;
  time?: string | null;
  memory?: number | null;
  status?: {
    id: number;
    description: string;
  };
}

export interface NormalizedJudge0Result {
  status: ExecutionStatus;
  statusId: number | null;
  statusDescription: string;
  languageId: number;
  languageName: string;
  stdout: string;
  stderr: string;
  compileOutput: string;
  errorDetails: string;
  executionTime: number | null;
  memoryKb: number | null;
}

export interface ResolvedLanguageInfo {
  key: SupportedLanguage;
  displayName: string;
  extension: string;
  judge0Id: number;
  judge0Name: string;
  verified: boolean;
}

const LANGUAGE_CACHE_TTL_MS = 30 * 60 * 1000;
const MAX_POLL_ATTEMPTS = 12;
const POLL_INTERVAL_MS = 800;

let languageCache: { fetchedAt: number; items: Judge0LanguageItem[] } | null = null;

function isConfigured(): boolean {
  return Boolean(env.JUDGE0_API_URL);
}

function buildHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json"
  };

  if (!env.JUDGE0_API_URL) return headers;

  let host = env.JUDGE0_API_HOST;
  if (!host) {
    try {
      const parsed = new URL(env.JUDGE0_API_URL);
      if (parsed.hostname.includes("rapidapi.com")) {
        host = parsed.hostname;
      }
    } catch {
      // Ignore malformed URL here; axios will report an explicit error.
    }
  }

  if (host && host.includes("rapidapi.com")) {
    headers["X-RapidAPI-Host"] = host;
    if (env.JUDGE0_API_KEY) {
      headers["X-RapidAPI-Key"] = env.JUDGE0_API_KEY;
    }
  } else if (env.JUDGE0_API_KEY) {
    headers["X-Auth-Token"] = env.JUDGE0_API_KEY;
  }

  return headers;
}

function createJudge0Client(): AxiosInstance {
  if (!isConfigured()) {
    throw new AppError(
      "Code execution service (Judge0) is not configured. Set JUDGE0_API_URL (and JUDGE0_API_KEY if required) in backend/.env.",
      503,
      "EXECUTION_SERVICE_NOT_CONFIGURED"
    );
  }

  return axios.create({
    baseURL: env.JUDGE0_API_URL,
    timeout: env.JUDGE0_REQUEST_TIMEOUT_MS,
    headers: buildHeaders()
  });
}

function encodeBase64(value: string): string {
  return Buffer.from(value, "utf8").toString("base64");
}

function decodeBase64(value: string | null | undefined): string {
  if (!value) return "";
  try {
    return Buffer.from(value, "base64").toString("utf8");
  } catch {
    return value;
  }
}

function mapJudge0Status(statusId: number | undefined): ExecutionStatus {
  if (!statusId) return "System error";
  if (statusId === 1 || statusId === 2) return "Queued";
  if (statusId === 3 || statusId === 4) return "Success";
  if (statusId === 5) return "Time Limit Exceeded";
  if (statusId === 6) return "Compilation error";
  if (statusId >= 7 && statusId <= 12) return "Runtime error";
  return "System error";
}

function extractVersionScore(name: string): number[] {
  const match = name.match(/(\d+(?:\.\d+)*)/);
  if (!match) return [0];
  return match[1].split(".").map((n) => Number.parseInt(n, 10) || 0);
}

function compareVersionsDesc(a: Judge0LanguageItem, b: Judge0LanguageItem): number {
  const av = extractVersionScore(a.name);
  const bv = extractVersionScore(b.name);
  const len = Math.max(av.length, bv.length);
  for (let i = 0; i < len; i++) {
    const diff = (bv[i] ?? 0) - (av[i] ?? 0);
    if (diff !== 0) return diff;
  }
  return b.id - a.id;
}

async function fetchJudge0Languages(client: AxiosInstance): Promise<Judge0LanguageItem[]> {
  if (languageCache && Date.now() - languageCache.fetchedAt < LANGUAGE_CACHE_TTL_MS) {
    return languageCache.items;
  }

  const response = await client.get<Judge0LanguageItem[]>("/languages");
  if (!Array.isArray(response.data)) {
    return [];
  }

  languageCache = {
    fetchedAt: Date.now(),
    items: response.data
  };

  return response.data;
}

export function clearJudge0LanguageCache(): void {
  languageCache = null;
}

export async function getSupportedLanguages(): Promise<ResolvedLanguageInfo[]> {
  let remoteLanguages: Judge0LanguageItem[] = [];
  let verified = false;

  if (isConfigured()) {
    try {
      const client = createJudge0Client();
      remoteLanguages = await fetchJudge0Languages(client);
      verified = remoteLanguages.length > 0;
    } catch {
      verified = false;
    }
  }

  return SUPPORTED_LANGUAGES.map((key) => {
    const cfg = LANGUAGE_CONFIGS[key];
    let matched: Judge0LanguageItem | undefined;

    if (remoteLanguages.length > 0) {
      for (const pattern of cfg.matchPatterns) {
        const candidates = remoteLanguages
          .filter((item) => pattern.test(item.name))
          .sort(compareVersionsDesc);
        if (candidates.length > 0) {
          matched = candidates[0];
          break;
        }
      }

      if (!matched) {
        matched = remoteLanguages.find((item) => item.id === cfg.defaultJudge0Id);
      }
    }

    return {
      key,
      displayName: cfg.displayName,
      extension: cfg.extension,
      judge0Id: matched ? matched.id : cfg.defaultJudge0Id,
      judge0Name: matched ? matched.name : cfg.displayName,
      verified: Boolean(matched && verified)
    };
  });
}

async function resolveLanguage(language: SupportedLanguage): Promise<ResolvedLanguageInfo> {
  const list = await getSupportedLanguages();
  const found = list.find((item) => item.key === language);
  if (!found) {
    throw new AppError(`Unsupported language: ${language}`, 400, "UNSUPPORTED_LANGUAGE");
  }
  return found;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function handleJudge0HttpError(err: unknown): never {
  if (err instanceof AppError) throw err;

  if (axios.isAxiosError(err)) {
    if (err.code === "ECONNABORTED" || err.message.toLowerCase().includes("timeout")) {
      throw new AppError(
        "The execution service timed out while running your code.",
        504,
        "EXECUTION_TIMEOUT"
      );
    }

    const status = err.response?.status;
    if (status === 401 || status === 403) {
      throw new AppError(
        "Code execution service authentication failed. Verify JUDGE0_API_KEY and JUDGE0_API_HOST.",
        502,
        "EXECUTION_AUTH_FAILED"
      );
    }
    if (status === 429) {
      throw new AppError(
        "Code execution provider rate limit exceeded. Please try again shortly.",
        429,
        "EXECUTION_PROVIDER_RATE_LIMIT"
      );
    }

    const providerMsg =
      (err.response?.data as { error?: string; message?: string } | undefined)?.error ||
      (err.response?.data as { error?: string; message?: string } | undefined)?.message;

    throw new AppError(
      providerMsg
        ? `Execution service error: ${providerMsg}`
        : "Failed to communicate with the code execution service.",
      502,
      "EXECUTION_SERVICE_ERROR"
    );
  }

  throw new AppError(
    "An unexpected error occurred while executing code.",
    502,
    "EXECUTION_SERVICE_ERROR"
  );
}

export async function runWithJudge0(input: {
  language: SupportedLanguage;
  code: string;
  stdin?: string;
}): Promise<NormalizedJudge0Result> {
  const client = createJudge0Client();
  const langInfo = await resolveLanguage(input.language);

  try {
    const createRes = await client.post<Judge0SubmissionResponse>(
      "/submissions",
      {
        language_id: langInfo.judge0Id,
        source_code: encodeBase64(input.code),
        stdin: input.stdin ? encodeBase64(input.stdin) : encodeBase64(""),
        cpu_time_limit: env.JUDGE0_CPU_TIME_LIMIT,
        wall_time_limit: env.JUDGE0_WALL_TIME_LIMIT,
        memory_limit: env.JUDGE0_MEMORY_LIMIT_KB
      },
      {
        params: {
          base64_encoded: "true",
          wait: "true"
        }
      }
    );

    let data = createRes.data;

    // If Judge0 returned a queued token without final result, poll with bounded attempts.
    const submissionToken = data.token;
    if (
      submissionToken &&
      (!data.status || data.status.id === 1 || data.status.id === 2)
    ) {
      for (let attempt = 0; attempt < MAX_POLL_ATTEMPTS; attempt++) {
        await sleep(POLL_INTERVAL_MS);
        const pollRes = await client.get<Judge0SubmissionResponse>(
          `/submissions/${encodeURIComponent(submissionToken)}`,
          {
            params: { base64_encoded: "true" }
          }
        );
        data = pollRes.data;
        if (data.status && data.status.id !== 1 && data.status.id !== 2) {
          break;
        }
      }
    }

    const statusId = data.status?.id ?? null;
    const statusDescription = data.status?.description || "Unknown";
    const status = mapJudge0Status(statusId ?? undefined);

    const stdout = decodeBase64(data.stdout);
    const stderr = decodeBase64(data.stderr);
    const compileOutput = decodeBase64(data.compile_output);
    const message = decodeBase64(data.message);

    const errorDetails = [compileOutput, stderr, message]
      .filter((part) => part.trim().length > 0)
      .join("\n");

    const executionTime =
      data.time !== null && data.time !== undefined && data.time !== ""
        ? Number.parseFloat(data.time)
        : null;

    return {
      status,
      statusId,
      statusDescription,
      languageId: langInfo.judge0Id,
      languageName: langInfo.judge0Name,
      stdout,
      stderr,
      compileOutput,
      errorDetails,
      executionTime:
        executionTime !== null && Number.isFinite(executionTime)
          ? executionTime
          : null,
      memoryKb:
        typeof data.memory === "number" && Number.isFinite(data.memory)
          ? data.memory
          : null
    };
  } catch (err) {
    handleJudge0HttpError(err);
  }
}

export function getJudge0ConfigStatus() {
  return {
    configured: isConfigured(),
    apiUrlSet: Boolean(env.JUDGE0_API_URL),
    apiKeySet: Boolean(env.JUDGE0_API_KEY)
  };
}
