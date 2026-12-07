import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { expect, test } from "vitest";

const repositoryRoot = fileURLToPath(new URL("../../../", import.meta.url));
const cliEntry = fileURLToPath(new URL("./cli.ts", import.meta.url));

function runVerify(...commandLine: string[]) {
  const run = spawnSync(process.execPath, [cliEntry, ...commandLine], {
    cwd: repositoryRoot,
    encoding: "utf8",
  });
  return { exitCode: run.status, output: `${run.stdout}${run.stderr}` };
}

test("an unknown command lists the commands the Feature's driver offers", () => {
  const run = runVerify("notes", "archive-everything");

  expect(run.exitCode).toBe(1);
  expect(run.output).toContain("notes has no command archive-everything");
  expect(run.output).toContain("create-note");
  expect(run.output).toContain("created-note-survives-reload");
});

test("an unknown Feature lists the Features that have drivers", () => {
  const run = runVerify("bookings", "create-booking");

  expect(run.exitCode).toBe(1);
  expect(run.output).toContain("No Feature named bookings");
  expect(run.output).toContain("accounts");
  expect(run.output).toContain("notes");
});

test("running without arguments explains the usage", () => {
  const run = runVerify();

  expect(run.exitCode).toBe(1);
  expect(run.output).toContain("pnpm verify <feature> <command>");
  expect(run.output).toContain("pnpm verify doctor");
  expect(run.output).toContain("pnpm verify add-feature-map <feature> <route> <role>");
});

test("add-feature-map refuses a Feature folder that does not exist", () => {
  const run = runVerify("add-feature-map", "invoices", "/invoices", "member");

  expect(run.exitCode).toBe(1);
  expect(run.output).toContain("apps/web/src/features/invoices does not exist");
});

test("add-feature-map refuses a role without seeded test accounts", () => {
  const run = runVerify("add-feature-map", "notes", "/notes", "owner");

  expect(run.exitCode).toBe(1);
  expect(run.output).toContain("pnpm verify add-feature-map <feature> <route> <role>");
  expect(run.output).toContain("admin, member or visitor");
});
