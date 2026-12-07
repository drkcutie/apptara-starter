import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, test } from "vitest";
import { listCommands, loadFeatures } from "../src/load-features.ts";

const repositoryRoot = fileURLToPath(new URL("../../../", import.meta.url));
const cliEntry = fileURLToPath(new URL("../src/cli.ts", import.meta.url));
const features = await loadFeatures(repositoryRoot);

function runVerify(...commandLine: string[]) {
  const run = spawnSync(process.execPath, [cliEntry, ...commandLine], {
    cwd: repositoryRoot,
    encoding: "utf8",
  });
  return { exitCode: run.status, output: `${run.stdout}${run.stderr}` };
}

function evidenceFolderIn(output: string): string {
  const folder = /^Evidence: (.+)$/m.exec(output)?.[1];
  if (folder === undefined) {
    throw new Error(`The CLI printed no evidence folder:\n${output}`);
  }
  return join(repositoryRoot, folder);
}

function isNonEmptyFile(path: string): boolean {
  return existsSync(path) && statSync(path).size > 0;
}

test("doctor finds the stack worth driving", () => {
  const run = runVerify("doctor");

  expect(run.output).toContain("The stack is worth driving.");
  expect(run.exitCode).toBe(0);
});

describe.each(features)("$name", ({ name, featureMap }) => {
  test.each(listCommands(featureMap).map(({ name: command }) => command))(
    "%s passes and leaves evidence",
    (command) => {
      const run = runVerify(name, command);

      expect(run.output).toContain(`ok ${name} ${command}`);
      expect(run.exitCode).toBe(0);
      const evidence = evidenceFolderIn(run.output);
      expect(isNonEmptyFile(join(evidence, "screenshot.png"))).toBe(true);
      expect(isNonEmptyFile(join(evidence, "trace.zip"))).toBe(true);
      expect(readFileSync(join(evidence, "accessibility.yaml"), "utf8")).toContain("- ");
      const apiReads: unknown = JSON.parse(readFileSync(join(evidence, "api-state.json"), "utf8"));
      expect(Array.isArray(apiReads)).toBe(true);
      if (featureMap.role !== "visitor") {
        expect(apiReads).toContainEqual(expect.objectContaining({ status: 200 }));
      }
    },
  );
});
