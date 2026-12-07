import { spawnSync } from "node:child_process";

const generatedPaths = ["packages/api-client", ".sqlx"];

function run(command: string, args: string[]): number | null {
  process.stdout.write(`$ ${command} ${args.join(" ")}\n`);
  const step = spawnSync(command, args, { stdio: "inherit" });
  if (step.error !== undefined) {
    throw step.error;
  }
  return step.status;
}

function changedGeneratedFiles(): string[] {
  const status = spawnSync("git", ["status", "--porcelain", "--", ...generatedPaths], {
    encoding: "utf8",
  });
  if (status.status !== 0) {
    throw new Error(`git status failed: ${status.stderr}`);
  }
  return status.stdout.split("\n").filter((line) => line !== "");
}

const isQueryCacheFresh =
  run("cargo", ["sqlx", "prepare", "--workspace", "--check", "--", "--all-targets"]) === 0;
if (!isQueryCacheFresh) {
  process.stdout.write(
    "A stale SQLx query cache is banned. Use `cargo sqlx prepare --workspace -- --all-targets` instead and commit .sqlx/.\n",
  );
  process.exitCode = 1;
}

if (run("pnpm", ["turbo", "run", "generate", "--force"]) !== 0) {
  process.exitCode = 1;
} else {
  const changes = changedGeneratedFiles();
  if (changes.length > 0) {
    process.stdout.write(
      `${changes.join("\n")}\nA stale generated API client is banned. Use \`pnpm generate\` instead and commit packages/api-client/.\n`,
    );
    process.exitCode = 1;
  }
}
