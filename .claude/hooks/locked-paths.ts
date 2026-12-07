import { existsSync, readFileSync } from "node:fs";
import { basename, isAbsolute, relative, resolve } from "node:path";
import { block, projectRoot, readHookInput, stringField } from "./hook-input.ts";
import { programWords, splitCommand } from "./shell-words.ts";

type Target = { absolute: string; path: string };

type LockedFolder = { folder: string; kind: string };

const askTheUser =
  "Use a request to the user instead: stop, explain what needs to change and why, and ask the user to make the edit.";

const lockedFileNames: { pattern: RegExp; kind: string }[] = [
  { pattern: /^eslint\.config\.[cm]?[jt]s$/, kind: "lint config" },
  { pattern: /^biome\.jsonc?$/, kind: "lint config" },
  { pattern: /^\.?clippy\.toml$/, kind: "lint config" },
  { pattern: /^\.?rustfmt\.toml$/, kind: "lint config" },
  { pattern: /^deny\.toml$/, kind: "lint config" },
  { pattern: /^sgconfig\.ya?ml$/, kind: "lint config" },
];

const lockedFiles = new Map([[".claude/settings.json", "Claude Code settings"]]);

const lockedFolders: LockedFolder[] = [
  { folder: "checks", kind: "custom checks and lint rules" },
  { folder: "packages/eslint-config", kind: "lint config" },
  { folder: ".claude/hooks", kind: "Claude Code hooks" },
  { folder: "crates/auth", kind: "auth code" },
  { folder: "crates/dev-issuer", kind: "auth code" },
  { folder: "apps/web/src/features/accounts", kind: "auth code" },
  { folder: "apps/web/src/shared/session", kind: "auth code" },
];

const migrationFile = /(^|\/)migrations\/[^/]+\.sql$/;
const worktreePrefix = /^\.claude\/worktrees\/[^/]+(\/|$)/;

function toTarget(root: string, base: string, path: string): Target | undefined {
  const absolute = isAbsolute(path) ? path : resolve(base, path);
  const fromRoot = relative(root, absolute);
  if (fromRoot.startsWith("..") || isAbsolute(fromRoot)) {
    return undefined;
  }
  return { absolute, path: fromRoot.split("\\").join("/").replace(worktreePrefix, "") };
}

function isInsideFolder(path: string, folder: string): boolean {
  return path === folder || path.startsWith(`${folder}/`);
}

function containsFolder(path: string, folder: string): boolean {
  return path !== "" && folder.startsWith(`${path.replace(/\/+$/, "")}/`);
}

function lockedReason(target: Target): string | undefined {
  const { path } = target;
  if (migrationFile.test(path) && existsSync(target.absolute)) {
    return `Editing existing migration \`${path}\` is banned (applied migrations never change). Use a new migration instead: add a later-numbered file next to it, or ask the user if the existing one really must change.`;
  }
  const kind =
    lockedFiles.get(path) ??
    lockedFileNames.find(({ pattern }) => pattern.test(basename(path)))?.kind ??
    lockedFolders.find(({ folder }) => isInsideFolder(path, folder) || containsFolder(path, folder))
      ?.kind;
  return kind === undefined
    ? undefined
    : `Editing \`${path}\` is banned (${kind}, locked for agents). ${askTheUser}`;
}

function lintLines(manifest: string): string {
  const kept: string[] = [];
  let isInLintTable = false;
  for (const rawLine of manifest.split("\n")) {
    const line = rawLine.trim();
    if (line.startsWith("[")) {
      isInLintTable = /^\[(workspace\.)?lints(\.[^\]]+)?\]$/.test(line);
    }
    if (line !== "" && (isInLintTable || /^lints(\.\w+)*\s*=/.test(line))) {
      kept.push(line);
    }
  }
  return kept.join("\n");
}

function applyEdit(text: string | undefined, edit: unknown): string | undefined {
  const oldString = stringField(edit, "old_string");
  const newString = stringField(edit, "new_string");
  if (text === undefined || oldString === undefined || newString === undefined) {
    return undefined;
  }
  if (!text.includes(oldString)) {
    return undefined;
  }
  const isReplaceAll =
    typeof edit === "object" && edit !== null && "replace_all" in edit && edit.replace_all === true;
  return isReplaceAll
    ? text.split(oldString).join(newString)
    : text.replace(oldString, () => newString);
}

function editedText(toolName: string, toolInput: unknown, current: string): string | undefined {
  if (toolName === "Write") {
    return stringField(toolInput, "content");
  }
  if (toolName === "MultiEdit") {
    const edits: unknown =
      typeof toolInput === "object" && toolInput !== null && "edits" in toolInput
        ? toolInput.edits
        : undefined;
    return Array.isArray(edits)
      ? edits.reduce<string | undefined>((text, edit) => applyEdit(text, edit), current)
      : undefined;
  }
  return applyEdit(current, toolInput);
}

function checkCargoLints(toolName: string, toolInput: unknown, target: Target): void {
  if (basename(target.path) !== "Cargo.toml") {
    return;
  }
  const current = existsSync(target.absolute) ? readFileSync(target.absolute, "utf8") : "";
  const next = editedText(toolName, toolInput, current);
  if (next !== undefined && lintLines(next) !== lintLines(current)) {
    block(
      `Editing the lints in \`${target.path}\` is banned (Cargo workspace lints, locked for agents). ${askTheUser}`,
    );
  }
}

const writeAllArguments = new Set([
  "rm",
  "rmdir",
  "mv",
  "tee",
  "touch",
  "truncate",
  "chmod",
  "chown",
  "unlink",
  "shred",
  "patch",
]);
const writeLastArgument = new Set(["cp", "install", "ln", "rsync"]);
const inPlaceEditors = new Set(["sed", "perl", "ruby"]);
const gitWriteSubcommands = new Set(["checkout", "restore", "rm", "mv", "clean", "reset"]);

function writtenArguments(words: string[]): string[] {
  const [program, ...rest] = programWords(words);
  if (program === undefined) {
    return [];
  }
  const name = basename(program);
  const operands = rest.filter((word) => !word.startsWith("-"));
  if (writeAllArguments.has(name)) {
    return operands;
  }
  if (writeLastArgument.has(name)) {
    return operands.slice(-1);
  }
  const isInPlace = rest.some((word) => /^-[a-zA-Z]*i/.test(word) || word.startsWith("--in-place"));
  if (inPlaceEditors.has(name) && isInPlace) {
    return operands.slice(1);
  }
  if (name === "git" && operands[0] !== undefined && gitWriteSubcommands.has(operands[0])) {
    return operands.slice(1);
  }
  if (name === "dd") {
    return rest.filter((word) => word.startsWith("of=")).map((word) => word.slice(3));
  }
  return [];
}

function bashWrites(command: string): string[] {
  return splitCommand(command).flatMap((segment) => [
    ...segment.writtenFiles,
    ...writtenArguments(segment.words),
  ]);
}

const input = readHookInput();
const root = projectRoot(input);
const base = stringField(input, "cwd") ?? root;
const toolName = stringField(input, "tool_name") ?? "";
const toolInput = input.tool_input;
const command = toolName === "Bash" ? stringField(toolInput, "command") : undefined;
const filePath = stringField(toolInput, "file_path") ?? stringField(toolInput, "notebook_path");
const paths =
  command === undefined ? (filePath === undefined ? [] : [filePath]) : bashWrites(command);

for (const path of paths) {
  const target = toTarget(root, base, path);
  if (target === undefined) {
    continue;
  }
  const reason = lockedReason(target);
  if (reason !== undefined) {
    block(reason);
  }
  if (command === undefined) {
    checkCargoLints(toolName, toolInput, target);
  }
}
