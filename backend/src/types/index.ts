export type UserRole = "user" | "admin";

export type ExecutionStatus =
  | "Success"
  | "Runtime error"
  | "Compilation error"
  | "Time Limit Exceeded"
  | "System error"
  | "Queued";

export interface AuthenticatedUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  isActive: boolean;
}

export interface ApiErrorDetail {
  field?: string;
  message: string;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  message: string;
  data?: T;
  code?: string;
  errors?: ApiErrorDetail[];
}
