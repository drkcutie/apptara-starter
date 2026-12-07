import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { block, projectRoot, readHookInput, stringField } from "./hook-input.ts";
import { programWords, splitCommand } from "./shell-words.ts";

const failureLimit = 3;
const pnpmChecks = new Set(["check", "lint", "typecheck", "test", "verify", "e2e"]);
const cargoChecks = new Set(["clippy", "test", "nextest"]);

function checkRun(command: string): string | undefined {
  const segment = splitCommand(command)
    .map(({ words }) => programWords(words))
    .find(([program, ...rest]) => {
      const name = program === undefined ? "" : basename(program);
      const operands = rest.filter((word) => !word.startsWith("-"));
      if (name === "pnpm") {
        return operands.some((word) => pnpmChecks.has(word) || word.startsWith("check:"));
      }
      return name === "cargo" && operands.some((word) => cargoChecks.has(word));
    });
  return segment?.join(" ");
}

function stateFile(root: string, sessionId: string): string {
  return join(
    root,
    ".claude",
    "state",
    "check-cap",
    `${sessionId.replace(/[^A-Za-z0-9_-]/g, "_")}.json`,
  );
}

function readFailures(file: string): number {
  if (!existsSync(file)) {
    return 0;
  }
  const parsed: unknown = JSON.parse(readFileSync(file, "utf8"));
  return typeof parsed === "object" &&
    parsed !== null &&
    "failures" in parsed &&
    typeof parsed.failures === "number"
    ? parsed.failures
    : 0;
}

function writeFailures(file: string, failures: number): void {
  if (failures === 0) {
    rmSync(file, { force: true });
    return;
  }
  mkdirSync(join(file, ".."), { recursive: true });
  writeFileSync(file, JSON.stringify({ failures }));
}

const input = readHookInput();
const file = stateFile(projectRoot(input), stringField(input, "session_id") ?? "unknown");
const event = stringField(input, "hook_event_name");
const command = stringField(input.tool_input, "command");
const run = command === undefined ? undefined : checkRun(command);

if (event === "UserPromptSubmit") {
  writeFailures(file, 0);
} else if (run !== undefined && event === "PostToolUse") {
  writeFailures(file, 0);
} else if (run !== undefined && event === "PostToolUseFailure" && input.is_interrupt !== true) {
  const failures = readFailures(file) + 1;
  writeFailures(file, failures);
  if (failures >= failureLimit) {
    block(
      `That was ${String(failures)} consecutive failed check runs this session, so further check runs are now blocked. Stop and report to the user: what still fails, what you tried, and what you need from them.`,
    );
  }
} else if (run !== undefined && event === "PreToolUse" && readFailures(file) >= failureLimit) {
  block(
    `Running \`${run}\` after ${String(failureLimit)} consecutive failed check runs is banned. Use a report to the user instead: stop, summarise what still fails and what you tried, and report to the user; their reply resets the count.`,
  );
}
