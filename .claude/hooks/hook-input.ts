import { readFileSync } from "node:fs";

export type HookInput = Record<string, unknown>;

export function readHookInput(): HookInput {
  const parsed: unknown = JSON.parse(readFileSync(0, "utf8"));
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    throw new Error("Hook input must be a JSON object.");
  }
  return Object.fromEntries(Object.entries(parsed));
}

export function stringField(record: unknown, name: string): string | undefined {
  if (typeof record !== "object" || record === null) {
    return undefined;
  }
  const value: unknown = Object.entries(record).find(([key]) => key === name)?.[1];
  return typeof value === "string" ? value : undefined;
}

export function projectRoot(input: HookInput): string {
  return process.env.CLAUDE_PROJECT_DIR ?? stringField(input, "cwd") ?? process.cwd();
}

export function block(reason: string): never {
  process.stderr.write(`${reason}\n`);
  process.exit(2);
}
