import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { relative } from "node:path";
import { fileURLToPath } from "node:url";

export type Formatter = {
  formats: (file: string) => boolean;
  findUnformatted: (root: string, files: string[]) => string[];
  write: (root: string, files: string[]) => void;
};

const biomeBinary = createRequire(import.meta.url).resolve("@biomejs/biome/bin/biome");
const biomeConfig = fileURLToPath(new URL("../../biome.json", import.meta.url));
const rustEdition = "2024";

function runTool(
  command: string,
  args: string[],
  root: string,
): { exitCode: number | null; stdout: string; stderr: string } {
  const run = spawnSync(command, args, { cwd: root, encoding: "utf8" });
  if (run.error !== undefined) {
    throw run.error;
  }
  return { exitCode: run.status, stdout: run.stdout, stderr: run.stderr };
}

function failOnToolError(name: string, run: { stdout: string; stderr: string }): never {
  throw new Error(`${name} failed without reporting a file:\n${run.stdout}${run.stderr}`);
}

export const biome: Formatter = {
  formats: (file) => /\.(ts|tsx|mts|cts|js|jsx|mjs|cjs)$/.test(file),
  findUnformatted: (root, files) => {
    if (files.length === 0) {
      return [];
    }
    const run = runTool(
      process.execPath,
      [biomeBinary, "format", `--config-path=${biomeConfig}`, "--reporter=github", ...files],
      root,
    );
    if (run.exitCode === 0) {
      return [];
    }
    const unformatted = [...run.stdout.matchAll(/^::error [^\n]*?file=([^,\n]+),/gm)].map((match) =>
      relative(root, match[1] ?? ""),
    );
    if (unformatted.length === 0) {
      failOnToolError("Biome", run);
    }
    return [...new Set(unformatted)].sort();
  },
  write: (root, files) => {
    if (files.length === 0) {
      return;
    }
    const run = runTool(
      process.execPath,
      [biomeBinary, "format", "--write", `--config-path=${biomeConfig}`, ...files],
      root,
    );
    if (run.exitCode !== 0) {
      failOnToolError("Biome", run);
    }
  },
};

export const rustfmt: Formatter = {
  formats: (file) => file.endsWith(".rs"),
  findUnformatted: (root, files) => {
    if (files.length === 0) {
      return [];
    }
    const run = runTool(
      "rustfmt",
      ["--check", "--files-with-diff", "--edition", rustEdition, ...files],
      root,
    );
    if (run.exitCode === 0) {
      return [];
    }
    const unformatted = run.stdout
      .split("\n")
      .filter((line) => line !== "")
      .map((line) => relative(root, line));
    if (unformatted.length === 0) {
      failOnToolError("rustfmt", run);
    }
    return [...new Set(unformatted)].sort();
  },
  write: (root, files) => {
    if (files.length === 0) {
      return;
    }
    const run = runTool("rustfmt", ["--edition", rustEdition, ...files], root);
    if (run.exitCode !== 0) {
      failOnToolError("rustfmt", run);
    }
  },
};
