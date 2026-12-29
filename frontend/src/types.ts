export type Language =
  | "python"
  | "javascript"
  | "typescript"
  | "java"
  | "c"
  | "cpp";

export type UserRole = "user" | "admin";

export interface UserPreferences {
  theme: "light" | "dark";
  autocomplete: boolean;
  editorFontSize: number;
  preferredLanguage: Language;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  preferences: UserPreferences;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CodeFile {
  id: string;
  projectId: string;
  name: string;
  language: Language;
  content: string;
  isEntry: boolean;
  createdAt: string;
  updatedAt: string;
}

export type Project = {
  id: string;
  name: string;
  description?: string;
  language: Language;
  folder: string;
  code: string;
  fileCount?: number;
  entryFileId?: string | null;
  files?: CodeFile[];
  updatedAt: string;
  createdAt?: string;
};

export type ExecutionStatus =
  | "Success"
  | "Runtime error"
  | "Compilation error"
  | "Time Limit Exceeded"
  | "System error"
  | "Queued";

export type RunRecord = {
  id: string;
  executionId?: string;
  projectId?: string | null;
  codeFileId?: string | null;
  projectName: string;
  language: Language;
  languageName?: string;
  status: ExecutionStatus;
  statusDescription?: string;
  time: string;
  memory?: string;
  output: string;
  stdout?: string;
  stderr?: string;
  compile_output?: string;
  errorDetails?: string;
  sourceCode?: string;
  stdin?: string;
  createdAt: string;
};

export interface SupportedLanguageInfo {
  key: Language;
  displayName: string;
  extension: string;
  judge0Id: number;
  judge0Name: string;
  verified: boolean;
}

export interface Pagination {
  total: number;
  page: number;
  limit: number;
  pages: number;
}

export interface AdminUserItem {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
  projectCount: number;
  executionCount: number;
}

export interface AdminUserDetails {
  user: UserProfile;
  counts: {
    projects: number;
    codeFiles: number;
    executions: number;
  };
  recentProjects: Array<{
    id: string;
    name: string;
    language: Language;
    folder: string;
    updatedAt: string;
  }>;
  recentExecutions: Array<{
    id: string;
    projectName: string;
    language: Language;
    status: ExecutionStatus;
    time: string;
    memory: string;
    createdAt: string;
  }>;
}

export interface AdminExecutionItem {
  id: string;
  projectName: string;
  language: Language;
  languageName?: string;
  status: ExecutionStatus;
  statusDescription?: string;
  stdout?: string;
  stderr?: string;
  compile_output?: string;
  errorDetails?: string;
  time: string;
  memory: string;
  createdAt: string;
  user: {
    id: string;
    name: string;
    email: string;
    role?: UserRole;
  } | null;
}

export interface AdminDashboardData {
  stats: {
    totalUsers: number;
    activeUsers: number;
    inactiveUsers: number;
    adminUsers: number;
    newUsersLast7Days: number;
    totalProjects: number;
    totalCodeFiles: number;
    totalExecutions: number;
    successfulExecutions: number;
    executionsLast24h: number;
    successRate: number;
  };
  languageBreakdown: Array<{ language: Language; count: number }>;
  statusBreakdown: Array<{ status: ExecutionStatus; count: number }>;
  recentExecutions: AdminExecutionItem[];
  recentUsers: Array<{
    id: string;
    name: string;
    email: string;
    role: UserRole;
    isActive: boolean;
    lastLoginAt: string | null;
    createdAt: string;
  }>;
  executionService: {
    configured: boolean;
    apiUrlSet: boolean;
    apiKeySet: boolean;
  };
}

export const ALL_LANGUAGES: Language[] = [
  "python",
  "javascript",
  "typescript",
  "java",
  "c",
  "cpp"
];

export const languageNames: Record<Language, string> = {
  python: "Python",
  java: "Java",
  c: "C",
  cpp: "C++",
  javascript: "JavaScript",
  typescript: "TypeScript"
};

export const languageBadges: Record<Language, string> = {
  python: "Py",
  java: "Jv",
  c: "C",
  cpp: "CPP",
  javascript: "JS",
  typescript: "TS"
};

export const extensions: Record<Language, string> = {
  python: "py",
  java: "java",
  c: "c",
  cpp: "cpp",
  javascript: "js",
  typescript: "ts"
};

export const starterCode: Record<Language, string> = {
  python: `# A little hello from the browser\nname = input("Your name: ")\nprint(f"Hello, {name}!")\n`,
  javascript: `// A little hello from the browser\nconst name = "CodeSpace";\nconsole.log(\`Hello, ${"${name}"}!\`);\n`,
  typescript: `// TypeScript starter\nconst greet = (name: string): string => {\n  return \`Hello, ${"${name}"}!\`;\n};\n\nconsole.log(greet("CodeSpace"));\n`,
  java: `public class Main {\n    public static void main(String[] args) {\n        System.out.println("Hello, developer!");\n    }\n}\n`,
  c: `#include <stdio.h>\n\nint main(void) {\n    printf("Hello, developer!\\n");\n    return 0;\n}\n`,
  cpp: `#include <iostream>\nusing namespace std;\n\nint main() {\n    cout << "Hello, developer!" << endl;\n    return 0;\n}\n`
};
