import type { Rule } from "../rule.ts";

const namedFile = /\.(ts|tsx|mts|cts|js|jsx|mjs|cjs|css)$/;
const kebabCase = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const nextJsRouteFolder = /^(\[{1,2}(\.\.\.)?[a-zA-Z0-9]+\]{1,2}|\([a-z0-9-]+\)|@[a-z0-9-]+)$/;

function isKebabCaseSegment(segment: string, isInsideAppRouter: boolean): boolean {
  if (isInsideAppRouter && nextJsRouteFolder.test(segment)) {
    return true;
  }
  return segment
    .replace(/^\./, "")
    .split(".")
    .every((part) => kebabCase.test(part));
}

function isKebabCasePath(file: string): boolean {
  const segments = file.split("/");
  return segments.every((segment, index) =>
    isKebabCaseSegment(segment, segments.slice(0, index).includes("app")),
  );
}

export const rule: Rule = {
  id: "kebab-case-files",
  message:
    "Files and folders not named in kebab-case are banned. Use kebab-case instead, for example note-list.tsx instead of NoteList.tsx; Next.js route folders such as [noteId] and (group) are allowed.",
  run: (project) =>
    project.files
      .filter((file) => namedFile.test(file))
      .filter((file) => !isKebabCasePath(file))
      .map((location) => ({ location })),
};
