import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { isAbsolute, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "smol-toml";
import type { Project } from "../project.ts";
import type { LintFinding } from "../rule.ts";

const repoRoot = fileURLToPath(new URL("../../../", import.meta.url));
const levelFlags = new Map([
  ["forbid", "-F"],
  ["deny", "-D"],
  ["warn", "-W"],
  ["allow", "-A"],
]);

type LintLevel = { name: string; flag: string; priority: number };

type CompilerMessage = {
  reason: "compiler-message";
  message: {
    message: string;
    code: { code: string } | null;
    level: string;
    spans: { file_name: string; line_start: number; column_start: number; is_primary: boolean }[];
  };
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readToml(path: string): Record<string, unknown> {
  return parse(readFileSync(path, "utf8"));
}

function lintLevels(group: string, table: unknown): LintLevel[] {
  if (!isRecord(table)) {
    return [];
  }
  return Object.entries(table).map(([lint, setting]) => {
    const level = isRecord(setting) ? setting.level : setting;
    const priority = isRecord(setting) ? setting.priority : 0;
    const flag = typeof level === "string" ? levelFlags.get(level) : undefined;
    if (flag === undefined || typeof priority !== "number") {
      throw new Error(
        `Cargo.toml lint ${group}.${lint} must set a level of forbid, deny, warn or allow.`,
      );
    }
    const name = group === "rust" ? lint : `${group}::${lint}`;
    return { name: name.replaceAll("-", "_"), flag, priority };
  });
}

export function workspaceLintFlags(): string[] {
  const workspace = readToml(join(repoRoot, "Cargo.toml")).workspace;
  const lints = isRecord(workspace) ? workspace.lints : undefined;
  if (!isRecord(lints)) {
    return [];
  }
  return Object.entries(lints)
    .flatMap(([group, table]) => lintLevels(group, table))
    .sort((left, right) => left.priority - right.priority)
    .flatMap(({ flag, name }) => [flag, name]);
}

function toolchainEnvironment(): Record<string, string> {
  const toolchainFile = join(repoRoot, "rust-toolchain.toml");
  const toolchain = existsSync(toolchainFile) ? readToml(toolchainFile).toolchain : undefined;
  const channel = isRecord(toolchain) ? toolchain.channel : undefined;
  return typeof channel === "string" && process.env.RUSTUP_TOOLCHAIN === undefined
    ? { RUSTUP_TOOLCHAIN: channel }
    : {};
}

function isCompilerMessage(value: unknown): value is CompilerMessage {
  return (
    isRecord(value) &&
    value.reason === "compiler-message" &&
    isRecord(value.message) &&
    Array.isArray(value.message.spans)
  );
}

function parseJsonLine(line: string): unknown {
  return line.startsWith("{") ? JSON.parse(line) : undefined;
}

function toFinding(project: Project, compiled: CompilerMessage): LintFinding | undefined {
  const { message } = compiled;
  const span = message.spans.find((candidate) => candidate.is_primary);
  if (span === undefined) {
    return undefined;
  }
  const file = isAbsolute(span.file_name) ? relative(project.root, span.file_name) : span.file_name;
  return {
    tool: "clippy",
    code: message.code?.code ?? null,
    text: message.message,
    location: `${file}:${String(span.line_start)}:${String(span.column_start)}`,
  };
}

export function runClippy(project: Project): LintFinding[] {
  const hasRust = project.files.some((file) => file.endsWith(".rs"));
  if (!hasRust || !existsSync(join(project.root, "Cargo.toml"))) {
    return [];
  }
  const run = spawnSync(
    "cargo",
    [
      "clippy",
      "--workspace",
      "--all-targets",
      "--quiet",
      "--message-format=json",
      "--",
      ...workspaceLintFlags(),
      "-D",
      "warnings",
    ],
    {
      cwd: project.root,
      encoding: "utf8",
      maxBuffer: 256 * 1024 * 1024,
      env: {
        ...process.env,
        ...toolchainEnvironment(),
        CLIPPY_CONF_DIR: repoRoot,
        SQLX_OFFLINE: "true",
      },
    },
  );
  if (run.error !== undefined) {
    throw run.error;
  }
  const checkedFiles = new Set(project.files);
  const findings = run.stdout
    .split("\n")
    .map(parseJsonLine)
    .filter(isCompilerMessage)
    .flatMap((compiled) => toFinding(project, compiled) ?? [])
    .filter((finding) => checkedFiles.has(finding.location.split(":")[0] ?? ""));
  if (run.status !== 0 && findings.length === 0) {
    return [{ tool: "clippy", code: null, text: run.stderr.trim(), location: "Cargo.toml" }];
  }
  return [...new Map(findings.map((finding) => [JSON.stringify(finding), finding])).values()];
}
