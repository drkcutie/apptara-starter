import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, test } from "vitest";

const hooksFolder = fileURLToPath(new URL("../../.claude/hooks/", import.meta.url));

type HookRun = { exitCode: number | null; stdout: string; stderr: string };

let projectDir = "";

beforeEach(() => {
  projectDir = mkdtempSync(join(tmpdir(), "claude-hooks-"));
});

afterEach(() => {
  rmSync(projectDir, { recursive: true, force: true });
});

function writeProjectFile(relativePath: string, content: string): void {
  const target = join(projectDir, relativePath);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, content);
}

function snakeCaseKeys(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(snakeCaseKeys);
  }
  if (typeof value !== "object" || value === null) {
    return value;
  }
  return Object.fromEntries(
    Object.entries(value).map(([key, entry]) => [
      key.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`),
      snakeCaseKeys(entry),
    ]),
  );
}

function hookPayload(payload: object): string {
  return JSON.stringify(snakeCaseKeys(payload));
}

function runHook(script: string, payload: object, extraEnv: Record<string, string> = {}): HookRun {
  const run = spawnSync(process.execPath, [join(hooksFolder, script)], {
    input: hookPayload({ sessionId: "session-1", cwd: projectDir, ...payload }),
    encoding: "utf8",
    env: { ...process.env, CLAUDE_PROJECT_DIR: projectDir, ...extraEnv },
  });
  return { exitCode: run.status, stdout: run.stdout, stderr: run.stderr };
}

function editFile(relativePath: string): HookRun {
  return runHook("locked-paths.ts", {
    hookEventName: "PreToolUse",
    toolName: "Edit",
    toolInput: { filePath: join(projectDir, relativePath), oldString: "a", newString: "b" },
  });
}

describe("locked-paths hook", () => {
  test("blocks an Edit of the ESLint config and tells the agent to ask the user", () => {
    const run = editFile("eslint.config.ts");
    expect(run.exitCode).toBe(2);
    expect(run.stderr).toContain("Editing `eslint.config.ts` is banned");
    expect(run.stderr).toContain("ask the user");
  });

  test("allows an Edit of ordinary source code", () => {
    const run = editFile("apps/web/src/features/notes/notes-list.tsx");
    expect(run.exitCode).toBe(0);
    expect(run.stderr).toBe("");
  });

  test.each([
    ["biome.json", "apps/web/package.json"],
    ["clippy.toml", "crates/settings/src/lib.rs"],
    ["rustfmt.toml", "rust-toolchain.toml"],
    ["deny.toml", "compose.yml"],
    ["sgconfig.yml", "compose.dev.yml"],
    ["apps/web/eslint.config.mjs", "apps/web/next.config.ts"],
    ["checks/src/rules/comments.ts", "docs/proposals.md"],
    ["checks/ast-grep/rules/no-unwrap.yml", "docs/adr/0001-rust-backend.md"],
    ["packages/eslint-config/src/escape-hatches.ts", "packages/logger/src/index.ts"],
    ["checks/src/lint/eslint.ts", "packages/verify/src/cli.ts"],
    [".claude/settings.json", ".claude/skills/verify/SKILL.md"],
    [".claude/hooks/locked-paths.ts", ".claude/skills/verify/features/notes.md"],
    ["crates/auth/src/lib.rs", "crates/database/src/lib.rs"],
    ["crates/dev-issuer/src/main.rs", "apps/api/src/features/notes/create.rs"],
    ["apps/web/src/features/accounts/sign-in.tsx", "apps/web/src/features/notes/index.ts"],
    ["apps/web/src/shared/session/session.ts", "apps/web/src/shared/format/date.ts"],
  ])("blocks an Edit of %s and allows %s", (locked, open) => {
    const blocked = editFile(locked);
    expect(blocked.exitCode).toBe(2);
    expect(blocked.stderr).toContain(`Editing \`${locked}\` is banned`);
    expect(editFile(open).exitCode).toBe(0);
  });

  test("blocks a Write over an existing migration and allows a new one", () => {
    writeProjectFile("apps/api/migrations/20261207000000_notes_create_table.sql", "select 1;");
    const write = (name: string): HookRun =>
      runHook("locked-paths.ts", {
        hookEventName: "PreToolUse",
        toolName: "Write",
        toolInput: {
          filePath: join(projectDir, "apps/api/migrations", name),
          content: "select 1;",
        },
      });
    const existing = write("20261207000000_notes_create_table.sql");
    expect(existing.exitCode).toBe(2);
    expect(existing.stderr).toContain("Use a new migration instead");
    expect(write("20261208000000_notes_add_title.sql").exitCode).toBe(0);
  });

  test("blocks edits inside agent worktrees the same way", () => {
    const run = editFile(".claude/worktrees/agent-1/eslint.config.ts");
    expect(run.exitCode).toBe(2);
    expect(run.stderr).toContain("Editing `eslint.config.ts` is banned");
  });

  test("blocks a NotebookEdit of a locked path", () => {
    const run = runHook("locked-paths.ts", {
      hookEventName: "PreToolUse",
      toolName: "NotebookEdit",
      toolInput: { notebookPath: join(projectDir, "checks/notes.ipynb"), newSource: "x" },
    });
    expect(run.exitCode).toBe(2);
  });

  test("allows edits outside the project", () => {
    const run = runHook("locked-paths.ts", {
      hookEventName: "PreToolUse",
      toolName: "Write",
      toolInput: { filePath: join(tmpdir(), "eslint.config.ts"), content: "" },
    });
    expect(run.exitCode).toBe(0);
  });
});

describe("locked-paths hook on Cargo lints", () => {
  const workspaceManifest = [
    "[workspace]",
    'members = ["apps/*"]',
    "",
    "[workspace.dependencies]",
    'serde = "1.0.0"',
    "",
    "[workspace.lints.clippy]",
    'unwrap_used = "deny"',
    "",
  ].join("\n");

  function editManifest(path: string, oldString: string, newString: string): HookRun {
    return runHook("locked-paths.ts", {
      hookEventName: "PreToolUse",
      toolName: "Edit",
      toolInput: { filePath: join(projectDir, path), oldString: oldString, newString: newString },
    });
  }

  test("blocks an Edit that changes workspace lints", () => {
    writeProjectFile("Cargo.toml", workspaceManifest);
    const run = editManifest("Cargo.toml", 'unwrap_used = "deny"', 'unwrap_used = "allow"');
    expect(run.exitCode).toBe(2);
    expect(run.stderr).toContain("Editing the lints in `Cargo.toml` is banned");
  });

  test("allows an Edit that adds a workspace dependency", () => {
    writeProjectFile("Cargo.toml", workspaceManifest);
    const run = editManifest("Cargo.toml", 'serde = "1.0.0"', 'serde = "1.0.0"\ntokio = "1.0.0"');
    expect(run.exitCode).toBe(0);
  });

  test("blocks a crate opting out of workspace lints", () => {
    writeProjectFile(
      "crates/settings/Cargo.toml",
      '[package]\nname = "settings"\n\n[lints]\nworkspace = true\n',
    );
    const run = editManifest("crates/settings/Cargo.toml", "[lints]\nworkspace = true\n", "");
    expect(run.exitCode).toBe(2);
  });
});

describe("locked-paths hook on Bash", () => {
  function bash(command: string): HookRun {
    return runHook("locked-paths.ts", {
      hookEventName: "PreToolUse",
      toolName: "Bash",
      toolInput: { command },
    });
  }

  test.each([
    "echo '{}' > biome.json",
    "cat x >> .claude/settings.json",
    "sed -i 's/deny/allow/' clippy.toml",
    "pnpm format && rm -rf checks/src/rules",
    "printf x | tee crates/auth/src/lib.rs",
    "mv apps/web/src/shared/session/session.ts /tmp/session.ts",
    "cp /tmp/config.ts eslint.config.ts",
    "git checkout -- .claude/hooks/locked-paths.ts",
  ])("blocks `%s`", (command) => {
    const run = bash(command);
    expect(run.exitCode).toBe(2);
    expect(run.stderr).toContain("is banned");
  });

  test.each([
    "cat eslint.config.ts",
    "grep -rn unwrap crates/auth/src",
    "cp eslint.config.ts /tmp/eslint.config.ts",
    "pnpm check > /tmp/check.log 2>&1",
    "echo hi > apps/web/src/features/notes/notes.md",
  ])("allows `%s`", (command) => {
    expect(bash(command).exitCode).toBe(0);
  });
});

describe("check-cap hook", () => {
  function bashEvent(event: string, command: string, sessionId = "session-1"): HookRun {
    return runHook("check-cap.ts", {
      sessionId: sessionId,
      hookEventName: event,
      toolName: "Bash",
      toolInput: { command },
      ...(event === "PostToolUseFailure" ? { error: "Exit code 1", isInterrupt: false } : {}),
    });
  }

  function fail(command: string, sessionId = "session-1"): HookRun {
    return bashEvent("PostToolUseFailure", command, sessionId);
  }

  function attempt(command: string, sessionId = "session-1"): HookRun {
    return bashEvent("PreToolUse", command, sessionId);
  }

  test("blocks the fourth check run after three consecutive failures", () => {
    fail("pnpm check");
    fail("pnpm --filter @repo/checks test");
    expect(attempt("pnpm check").exitCode).toBe(0);
    const third = fail("cargo clippy --workspace");
    expect(third.stderr).toContain("report to the user");
    const fourth = attempt("pnpm typecheck");
    expect(fourth.exitCode).toBe(2);
    expect(fourth.stderr).toContain(
      "Running `pnpm typecheck` after 3 consecutive failed check runs is banned",
    );
    expect(fourth.stderr).toContain("report to the user");
  });

  test("counts pnpm verify and pnpm e2e as check runs", () => {
    fail("pnpm verify");
    fail("pnpm e2e");
    fail("pnpm verify notes");
    expect(attempt("pnpm e2e").exitCode).toBe(2);
  });

  test("still allows commands that are not check runs once capped", () => {
    fail("pnpm check");
    fail("pnpm check");
    fail("pnpm check");
    expect(attempt("git status").exitCode).toBe(0);
    expect(attempt("cargo test -p api").exitCode).toBe(2);
  });

  test("resets the count after a passing check run", () => {
    fail("pnpm check");
    fail("pnpm check");
    bashEvent("PostToolUse", "pnpm lint");
    fail("pnpm check");
    fail("pnpm check");
    expect(attempt("pnpm check").exitCode).toBe(0);
  });

  test("resets the count when the user replies", () => {
    fail("pnpm check");
    fail("pnpm check");
    fail("pnpm check");
    runHook("check-cap.ts", { hookEventName: "UserPromptSubmit", prompt: "carry on" });
    expect(attempt("pnpm check").exitCode).toBe(0);
  });

  test("ignores failures of other commands and interrupted runs", () => {
    fail("pnpm seed");
    fail("ls missing");
    fail("pnpm check");
    runHook("check-cap.ts", {
      hookEventName: "PostToolUseFailure",
      toolName: "Bash",
      toolInput: { command: "pnpm check" },
      error: "Interrupted",
      isInterrupt: true,
    });
    fail("pnpm check");
    expect(attempt("pnpm check").exitCode).toBe(0);
  });

  test("counts each session separately", () => {
    fail("pnpm check", "session-a");
    fail("pnpm check", "session-a");
    fail("pnpm check", "session-a");
    expect(attempt("pnpm check", "session-b").exitCode).toBe(0);
    expect(attempt("pnpm check", "session-a").exitCode).toBe(2);
  });
});

describe("project settings", () => {
  const repositoryRoot = fileURLToPath(new URL("../../", import.meta.url));
  const settings: unknown = JSON.parse(
    readFileSync(join(repositoryRoot, ".claude/settings.json"), "utf8"),
  );

  function registeredCommands(value: unknown): string[] {
    if (Array.isArray(value)) {
      return value.flatMap(registeredCommands);
    }
    if (typeof value !== "object" || value === null) {
      return [];
    }
    return Object.entries(value).flatMap(([key, entry]) =>
      key === "command" && typeof entry === "string" ? [entry] : registeredCommands(entry),
    );
  }

  test("registers all three hooks", () => {
    const scripts = registeredCommands(settings).map((command) =>
      basename(command.replace(/"$/, "")),
    );
    expect(new Set(scripts)).toEqual(new Set(["locked-paths.ts", "check-cap.ts", "heartbeat.ts"]));
  });

  test.each(registeredCommands(settings))("runs `%s` as registered", (command) => {
    const run = spawnSync("/bin/sh", ["-c", command], {
      input: hookPayload({
        sessionId: "settings-smoke",
        cwd: projectDir,
        hookEventName: "PreToolUse",
        toolName: "Bash",
        toolInput: { command: "git status" },
      }),
      encoding: "utf8",
      env: { PATH: dirname(process.execPath), CLAUDE_PROJECT_DIR: repositoryRoot },
    });
    expect(run.stderr).toBe("");
    expect(run.status).toBe(0);
  });
});

describe("heartbeat hook", () => {
  const hoursAgo = (hours: number): string =>
    new Date(Date.now() - hours * 3_600_000).toISOString();

  function sessionStart(ghOutput: string | undefined, ghExitCode = 0): HookRun {
    const binFolder = join(projectDir, "bin");
    mkdirSync(binFolder, { recursive: true });
    if (ghOutput !== undefined) {
      writeFileSync(
        join(binFolder, "gh"),
        `#!/bin/sh\nprintf '%s' "$FAKE_GH_OUTPUT"\nexit ${String(ghExitCode)}\n`,
        {
          mode: 0o755,
        },
      );
    }
    return runHook(
      "heartbeat.ts",
      { hookEventName: "SessionStart", source: "startup" },
      { PATH: binFolder, FAKE_GH_OUTPUT: ghOutput ?? "" },
    );
  }

  test("stays quiet when the heartbeat is recent", () => {
    const body = `Last run: ${hoursAgo(2)}\nStatus: ok`;
    const run = sessionStart(JSON.stringify([{ body }]));
    expect(run.exitCode).toBe(0);
    expect(run.stdout).toBe("");
  });

  test("warns when the heartbeat is older than 36 hours", () => {
    const body = `Last run: ${hoursAgo(40)}\nStatus: ok`;
    const run = sessionStart(JSON.stringify([{ body }]));
    expect(run.exitCode).toBe(0);
    expect(run.stdout).toContain("The daily scheduled task last reported 40 hours ago");
  });

  test("uses the newest timestamp in the heartbeat body", () => {
    const body = `Previous: ${hoursAgo(80)}\nLast run: ${hoursAgo(1)}`;
    expect(sessionStart(JSON.stringify([{ body }])).stdout).toBe("");
  });

  test("warns when no heartbeat issue exists", () => {
    const run = sessionStart("[]");
    expect(run.exitCode).toBe(0);
    expect(run.stdout).toContain("No heartbeat from the daily scheduled task");
  });

  test("prints a short notice when gh is missing", () => {
    const run = sessionStart(undefined);
    expect(run.exitCode).toBe(0);
    expect(run.stdout).toContain("Heartbeat check skipped");
  });

  test("prints a short notice when gh fails", () => {
    const run = sessionStart("", 1);
    expect(run.exitCode).toBe(0);
    expect(run.stdout).toContain("Heartbeat check skipped");
  });
});
