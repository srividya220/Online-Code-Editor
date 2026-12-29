
import type { Project, RunRecord, Language } from "./types";
import { starterCode } from "./types";

// No dummy projects or execution records.
export const getProjects = (): Project[] => {
  try {
    return JSON.parse(
      localStorage.getItem("codespace.projects") || "[]"
    );
  } catch {
    return [];
  }
};

export const saveProjects = (items: Project[]): void => {
  localStorage.setItem(
    "codespace.projects",
    JSON.stringify(items)
  );
};

export const getRuns = (): RunRecord[] => {
  try {
    return JSON.parse(
      localStorage.getItem("codespace.runs") || "[]"
    );
  } catch {
    return [];
  }
};

export const saveRuns = (items: RunRecord[]): void => {
  localStorage.setItem(
    "codespace.runs",
    JSON.stringify(items)
  );
};

export const createProject = (
  name: string,
  language: Language
): Project => ({
  id: crypto.randomUUID(),
  name,
  language,
  folder: "Personal",
  code: starterCode[language],
  updatedAt: "Just now",
});
