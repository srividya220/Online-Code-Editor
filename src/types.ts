export type Language = "python" | "javascript" | "java" | "c" | "cpp";
export type Project = {
  id: string; name: string; language: Language; folder: string;
  code: string; updatedAt: string;
};
export type RunRecord = {
  id: string; projectName: string; language: Language;
  status: "Success" | "Runtime error" | "Compilation error" | "Queued";
  time: string; output: string; createdAt: string;
};
export const languageNames: Record<Language, string> = {
  python: "Python", java: "Java", c: "C", cpp: "C++", javascript: "JavaScript"
};
export const extensions: Record<Language, string> = {
  python: "py", java: "java", c: "c", cpp: "cpp", javascript: "js"
};
export const starterCode: Record<Language, string> = {
  python: `# A little hello from the browser\nname = input("Your name: ")\nprint(f"Hello, {name}!")\n`,
  javascript: `// A little hello from the browser\nconst name = "CodeSpace";\nconsole.log(\`Hello, ${"${name}"}!\`);\n`,
  java: `public class Main {\n    public static void main(String[] args) {\n        System.out.println("Hello, developer!");\n    }\n}\n`,
  c: `#include <stdio.h>\n\nint main(void) {\n    printf("Hello, developer!\\n");\n    return 0;\n}\n`,
  cpp: `#include <iostream>\nusing namespace std;\n\nint main() {\n    cout << "Hello, developer!" << endl;\n    return 0;\n}\n`
};
