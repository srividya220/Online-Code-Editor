export const SUPPORTED_LANGUAGES = [
  "python",
  "javascript",
  "typescript",
  "java",
  "c",
  "cpp"
] as const;

export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number];

export interface LanguageConfig {
  key: SupportedLanguage;
  displayName: string;
  extension: string;
  /** Standard Judge0 CE fallback ID; overridden dynamically when Judge0 /languages is reachable. */
  defaultJudge0Id: number;
  /** Patterns matched against Judge0 /languages `name` field to pick the latest matching version. */
  matchPatterns: RegExp[];
  defaultFileName: string;
}

export const LANGUAGE_CONFIGS: Record<SupportedLanguage, LanguageConfig> = {
  python: {
    key: "python",
    displayName: "Python",
    extension: "py",
    defaultJudge0Id: 71,
    matchPatterns: [/^python\s*\(3\./i, /^python\s*3/i],
    defaultFileName: "main.py"
  },
  javascript: {
    key: "javascript",
    displayName: "JavaScript",
    extension: "js",
    defaultJudge0Id: 63,
    matchPatterns: [/^javascript\s*\(node\.js/i, /^javascript/i],
    defaultFileName: "main.js"
  },
  typescript: {
    key: "typescript",
    displayName: "TypeScript",
    extension: "ts",
    defaultJudge0Id: 74,
    matchPatterns: [/^typescript\s*\(/i, /^typescript/i],
    defaultFileName: "main.ts"
  },
  java: {
    key: "java",
    displayName: "Java",
    extension: "java",
    defaultJudge0Id: 62,
    matchPatterns: [/^java\s*\(openjdk/i, /^java\s*\(/i],
    defaultFileName: "Main.java"
  },
  c: {
    key: "c",
    displayName: "C",
    extension: "c",
    defaultJudge0Id: 50,
    matchPatterns: [/^c\s*\(gcc/i, /^c\s*\(clang/i],
    defaultFileName: "main.c"
  },
  cpp: {
    key: "cpp",
    displayName: "C++",
    extension: "cpp",
    defaultJudge0Id: 54,
    matchPatterns: [/^c\+\+\s*\(gcc/i, /^c\+\+\s*\(clang/i],
    defaultFileName: "main.cpp"
  }
};

export const STARTER_CODE: Record<SupportedLanguage, string> = {
  python: `# A little hello from the browser\nname = input("Your name: ")\nprint(f"Hello, {name}!")\n`,
  javascript: `// A little hello from the browser\nconst name = "CodeSpace";\nconsole.log(\`Hello, \${name}!\`);\n`,
  typescript: `// TypeScript starter\nconst greet = (name: string): string => {\n  return \`Hello, \${name}!\`;\n};\n\nconsole.log(greet("CodeSpace"));\n`,
  java: `public class Main {\n    public static void main(String[] args) {\n        System.out.println("Hello, developer!");\n    }\n}\n`,
  c: `#include <stdio.h>\n\nint main(void) {\n    printf("Hello, developer!\\n");\n    return 0;\n}\n`,
  cpp: `#include <iostream>\nusing namespace std;\n\nint main() {\n    cout << "Hello, developer!" << endl;\n    return 0;\n}\n`
};
