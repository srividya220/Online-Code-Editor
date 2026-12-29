import axios from "axios";
import type { Language } from "../types";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api",
  timeout: 30000,
  headers: { "Content-Type": "application/json" },
});

export interface ExecuteCodePayload {
  language: Language;
  code: string;
  stdin: string;
}

export interface ExecuteCodeResponse {
  stdout?: string;
  stderr?: string;
  compile_output?: string;
  status?: string;
  time?: string;
  memory?: string;
}

export async function executeCode(
  payload: ExecuteCodePayload
): Promise<ExecuteCodeResponse> {
  const response = await api.post<ExecuteCodeResponse>("/executions/run", payload);
  return response.data;
}

export default api;
