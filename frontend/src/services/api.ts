import axios from "axios";
import type {
  AdminDashboardData,
  AdminExecutionItem,
  AdminUserDetails,
  AdminUserItem,
  CodeFile,
  ExecutionStatus,
  Language,
  Pagination,
  Project,
  RunRecord,
  SupportedLanguageInfo,
  UserPreferences,
  UserProfile
} from "../types";

export const TOKEN_STORAGE_KEY = "codespace.token";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api",
  timeout: 30000,
  headers: { "Content-Type": "application/json" }
});

let unauthorizedHandler: (() => void) | null = null;

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

export function getStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null): void {
  try {
    if (token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors (e.g., private mode quota limits)
  }
}

api.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const url: string = error?.config?.url || "";
    const isAuthAttempt =
      url.includes("/auth/login") ||
      url.includes("/auth/register") ||
      url.includes("/auth/google");

    if (status === 401 && !isAuthAttempt && getStoredToken()) {
      setStoredToken(null);
      if (unauthorizedHandler) {
        unauthorizedHandler();
      }
    }
    return Promise.reject(error);
  }
);

interface Envelope<T> {
  success: boolean;
  message: string;
  data: T;
}

export function getApiErrorMessage(
  err: unknown,
  fallback = "Something went wrong. Please try again."
): string {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as
      | { message?: string; errors?: Array<{ message: string }> }
      | undefined;
    if (data?.message) return data.message;
    if (data?.errors?.[0]?.message) return data.errors[0].message;
    if (err.code === "ERR_NETWORK") {
      return "Cannot reach the backend server. Ensure the API server is running.";
    }
    if (err.code === "ECONNABORTED") {
      return "Request timed out. Please try again.";
    }
  }
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

function normalizeRunRecord(raw: Record<string, unknown>): RunRecord {
  const stdout = String(raw.stdout || "");
  const stderr = String(raw.stderr || "");
  const compileOutput = String(raw.compile_output || "");
  const errorDetails = String(raw.errorDetails || "");
  const output =
    stdout ||
    compileOutput ||
    stderr ||
    errorDetails ||
    "Execution completed with no output.";

  return {
    id: String(raw.id || raw.executionId || ""),
    executionId: raw.executionId ? String(raw.executionId) : undefined,
    projectId: raw.projectId ? String(raw.projectId) : null,
    codeFileId: raw.codeFileId ? String(raw.codeFileId) : null,
    projectName: String(raw.projectName || "Quick run"),
    language: (raw.language as Language) || "python",
    languageName: raw.languageName ? String(raw.languageName) : undefined,
    status: (raw.status as ExecutionStatus) || "Queued",
    statusDescription: raw.statusDescription ? String(raw.statusDescription) : undefined,
    time: String(raw.time || "—"),
    memory: raw.memory ? String(raw.memory) : "—",
    output,
    stdout,
    stderr,
    compile_output: compileOutput,
    errorDetails,
    sourceCode: raw.sourceCode ? String(raw.sourceCode) : undefined,
    stdin: raw.stdin ? String(raw.stdin) : undefined,
    createdAt: String(raw.createdAt || new Date().toISOString())
  };
}

// --- Auth API ---
export const authApi = {
  async register(payload: { name: string; email: string; password: string }) {
    const res = await api.post<Envelope<{ token: string; user: UserProfile }>>(
      "/auth/register",
      payload
    );
    return res.data.data;
  },

  async login(payload: { email: string; password: string }) {
    const res = await api.post<Envelope<{ token: string; user: UserProfile }>>(
      "/auth/login",
      payload
    );
    return res.data.data;
  },

  async googleLogin(credential: string) {
    const res = await api.post<Envelope<{ token: string; user: UserProfile }>>(
      "/auth/google",
      { credential }
    );
    return res.data.data;
  },

  async logout() {
    const res = await api.post<Envelope<{ loggedOut: boolean }>>("/auth/logout");
    return res.data.data;
  },

  async me() {
    const res = await api.get<Envelope<{ user: UserProfile }>>("/auth/me");
    return res.data.data.user;
  }
};

// --- Users API ---
export const userApi = {
  async getProfile() {
    const res = await api.get<Envelope<{ user: UserProfile }>>("/users/profile");
    return res.data.data.user;
  },

  async updateProfile(payload: {
    name?: string;
    preferences?: Partial<UserPreferences>;
  }) {
    const res = await api.put<Envelope<{ user: UserProfile }>>(
      "/users/profile",
      payload
    );
    return res.data.data.user;
  }
};

// --- Projects API ---
export const projectApi = {
  async list(params?: {
    search?: string;
    language?: Language;
    folder?: string;
    page?: number;
    limit?: number;
  }) {
    const res = await api.get<Envelope<{ items: Project[]; pagination: Pagination }>>(
      "/projects",
      { params }
    );
    return res.data.data;
  },

  async getById(id: string) {
    const res = await api.get<Envelope<Project>>(`/projects/${id}`);
    return res.data.data;
  },

  async create(payload: {
    name: string;
    description?: string;
    folder?: string;
    language: Language;
    code?: string;
  }) {
    const res = await api.post<Envelope<Project>>("/projects", payload);
    return res.data.data;
  },

  async update(
    id: string,
    payload: {
      name?: string;
      description?: string;
      folder?: string;
      language?: Language;
    }
  ) {
    const res = await api.put<Envelope<Project>>(`/projects/${id}`, payload);
    return res.data.data;
  },

  async remove(id: string) {
    const res = await api.delete<Envelope<{ id: string; deleted: boolean }>>(
      `/projects/${id}`
    );
    return res.data.data;
  }
};

// --- Code Files API ---
export const codeFileApi = {
  async list(params?: { projectId?: string; language?: Language }) {
    const res = await api.get<Envelope<{ items: CodeFile[] }>>("/code", { params });
    return res.data.data.items;
  },

  async getById(id: string) {
    const res = await api.get<Envelope<CodeFile>>(`/code/${id}`);
    return res.data.data;
  },

  async create(payload: {
    projectId: string;
    name: string;
    language: Language;
    content: string;
    isEntry?: boolean;
  }) {
    const res = await api.post<Envelope<CodeFile>>("/code", payload);
    return res.data.data;
  },

  async update(
    id: string,
    payload: {
      name?: string;
      language?: Language;
      content?: string;
      isEntry?: boolean;
    }
  ) {
    const res = await api.put<Envelope<CodeFile>>(`/code/${id}`, payload);
    return res.data.data;
  },

  async remove(id: string) {
    const res = await api.delete<Envelope<{ id: string; deleted: boolean }>>(
      `/code/${id}`
    );
    return res.data.data;
  }
};

// --- Executions API ---
export interface ExecuteCodePayload {
  language: Language;
  code: string;
  stdin: string;
  projectId?: string | null;
  codeFileId?: string | null;
  projectName?: string;
}

export async function executeCode(
  payload: ExecuteCodePayload
): Promise<RunRecord> {
  const res = await api.post<Envelope<Record<string, unknown>>>(
    "/executions/run",
    payload
  );
  return normalizeRunRecord(res.data.data);
}

export const executionApi = {
  run: executeCode,

  async languages() {
    const res = await api.get<Envelope<{ languages: SupportedLanguageInfo[] }>>(
      "/executions/languages"
    );
    return res.data.data.languages;
  },

  async history(params?: {
    status?: ExecutionStatus;
    language?: Language;
    projectId?: string;
    page?: number;
    limit?: number;
  }) {
    const res = await api.get<
      Envelope<{ items: Record<string, unknown>[]; pagination: Pagination }>
    >("/executions/history", { params });
    return {
      items: res.data.data.items.map(normalizeRunRecord),
      pagination: res.data.data.pagination
    };
  },

  async getById(id: string) {
    const res = await api.get<Envelope<Record<string, unknown>>>(`/executions/${id}`);
    return normalizeRunRecord(res.data.data);
  }
};

// --- Admin API ---
export const adminApi = {
  async dashboard() {
    const res = await api.get<Envelope<AdminDashboardData>>("/admin/dashboard");
    return res.data.data;
  },

  async users(params?: {
    search?: string;
    role?: "user" | "admin";
    status?: "active" | "inactive";
    page?: number;
    limit?: number;
  }) {
    const res = await api.get<
      Envelope<{ items: AdminUserItem[]; pagination: Pagination }>
    >("/admin/users", { params });
    return res.data.data;
  },

  async userDetails(id: string) {
    const res = await api.get<Envelope<AdminUserDetails>>(`/admin/users/${id}`);
    return res.data.data;
  },

  async updateUserStatus(id: string, isActive: boolean) {
    const res = await api.patch<Envelope<{ user: AdminUserItem }>>(
      `/admin/users/${id}/status`,
      { isActive }
    );
    return res.data.data.user;
  },

  async executions(params?: {
    status?: ExecutionStatus;
    language?: Language;
    userId?: string;
    page?: number;
    limit?: number;
  }) {
    const res = await api.get<
      Envelope<{ items: AdminExecutionItem[]; pagination: Pagination }>
    >("/admin/executions", { params });
    return res.data.data;
  }
};

export default api;
