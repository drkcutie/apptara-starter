import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import type { Project } from "./project.ts";
import type { Violation } from "./rule.ts";

type ClippyFinding = { lint: string; location: string };

const clippyConfigFolder = fileURLToPath(new URL("../..", import.meta.url));
const findingsByRoot = new Map<string, ClippyFinding[]>();

export const namingLints = [
  "clippy::disallowed_names",
  "clippy::module_name_repetitions",
  "non_snake_case",
  "non_camel_case_types",
  "non_upper_case_globals",
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function readFinding(line: string): ClippyFinding | undefined {
  if (!line.startsWith("{")) {
    return undefined;
  }
  const parsed: unknown = JSON.parse(line);
  if (!isRecord(parsed) || parsed.reason !== "compiler-message" || !isRecord(parsed.message)) {
    return undefined;
  }
  const { code, spans, level } = parsed.message;
  if (level !== "error" || !isRecord(code) || typeof code.code !== "string") {
    return undefined;
  }
  const primarySpan: unknown = Array.isArray(spans)
    ? spans.find((span) => isRecord(span) && span.is_primary === true)
    : undefined;
  if (!isRecord(primarySpan)) {
    return undefined;
  }
  return {
    lint: code.code,
    location: `${String(primarySpan.file_name)}:${String(primarySpan.line_start)}`,
  };
}

function runClippy(project: Project): ClippyFinding[] {
  const hasRustSource = project.files.some((file) => file.endsWith(".rs"));
  if (!hasRustSource || !existsSync(join(project.root, "Cargo.toml"))) {
    return [];
  }
  const lockedArgs = existsSync(join(project.root, "Cargo.lock")) ? ["--locked"] : [];
  const run = spawnSync(
    "cargo",
    [
      "clippy",
      "--workspace",
      "--all-targets",
      "--quiet",
      "--message-format=json",
      ...lockedArgs,
      "--",
      ...namingLints.flatMap((lint) => ["-D", lint]),
    ],
    {
      cwd: project.root,
      encoding: "utf8",
      maxBuffer: 256 * 1024 * 1024,
      env: { ...process.env, CLIPPY_CONF_DIR: clippyConfigFolder, SQLX_OFFLINE: "true" },
    },
  );
  if (run.error !== undefined) {
    throw run.error;
  }
  const findings = run.stdout
    .split("\n")
    .map(readFinding)
    .filter((finding) => finding !== undefined);
  const hasCompileError = findings.some((finding) => /^E\d+$/.test(finding.lint));
  if (hasCompileError || (run.status !== 0 && findings.length === 0)) {
    throw new Error(`cargo clippy could not compile ${project.root}:\n${run.stdout}${run.stderr}`);
  }
  return findings;
}

export function findClippyViolations(project: Project, lints: string[]): Violation[] {
  const findings = findingsByRoot.get(project.root) ?? runClippy(project);
  findingsByRoot.set(project.root, findings);
  const locations = findings
    .filter((finding) => lints.includes(finding.lint))
    .map(({ location }) => location);
  return [...new Set(locations)].map((location) => ({ location }));
}
