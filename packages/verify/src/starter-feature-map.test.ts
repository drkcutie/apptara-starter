import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, expect, test } from "vitest";
import { type StarterFeatureMapOptions, writeStarterFeatureMap } from "./starter-feature-map.ts";

const checkEntry = fileURLToPath(new URL("../../../checks/src/main.ts", import.meta.url));

const sampleFeatureFiles: Record<string, string> = {
  "apps/web/package.json": '{\n  "name": "web"\n}\n',
  "apps/web/src/app/booking-slots/page.tsx":
    'import { SlotList } from "@/features/booking-slots";\n\nexport default function BookingSlotsPage() {\n  return <SlotList slots={[]} />;\n}\n',
  "apps/web/src/features/booking-slots/index.ts":
    'export { listSlots } from "./api/list-slots";\nexport { SlotList } from "./components/slot-list";\n',
  "apps/web/src/features/booking-slots/api/list-slots.ts":
    "export async function listSlots(): Promise<string[]> {\n  return [];\n}\n",
  "apps/web/src/features/booking-slots/components/slot-list.tsx":
    "export function SlotList({ slots }: { slots: string[] }) {\n  return (\n    <ul>\n      {slots.map((slot) => (\n        <li key={slot}>{slot}</li>\n      ))}\n    </ul>\n  );\n}\n",
};

let projectRoot = "";

function git(...args: string[]) {
  return spawnSync(
    "git",
    ["-c", "user.name=verify", "-c", "user.email=verify@example.invalid", ...args],
    { cwd: projectRoot, encoding: "utf8" },
  );
}

function runCheck() {
  const run = spawnSync(process.execPath, [checkEntry], { cwd: projectRoot, encoding: "utf8" });
  return { exitCode: run.status, output: `${run.stdout}${run.stderr}` };
}

beforeEach(() => {
  projectRoot = mkdtempSync(join(tmpdir(), "starter-feature-map-"));
  for (const [path, contents] of Object.entries(sampleFeatureFiles)) {
    mkdirSync(dirname(join(projectRoot, path)), { recursive: true });
    writeFileSync(join(projectRoot, path), contents);
  }
  git("init", "--quiet");
  git("add", "--all");
  git("commit", "--quiet", "--no-gpg-sign", "--message", "add booking slots");
});

afterEach(() => {
  rmSync(projectRoot, { recursive: true, force: true });
});

test("a new Feature without a map or driver fails pnpm check", () => {
  const run = runCheck();

  expect(run.output).toContain("feature-map-presence: ");
  expect(run.exitCode).toBe(1);
});

test("the starter map and driver pass pnpm check for a new Feature", () => {
  writeStarterFeatureMap(projectRoot, {
    feature: "booking-slots",
    route: "/booking-slots",
    role: "member",
  });

  const run = runCheck();

  expect(run.output).toContain("pnpm check passed");
  expect(run.exitCode).toBe(0);
});

test("the starter map names the driver's command and the current commit", () => {
  const written = writeStarterFeatureMap(projectRoot, {
    feature: "booking-slots",
    route: "/booking-slots",
    role: "member",
  });
  const headCommit = git("rev-parse", "--short", "HEAD").stdout.trim();

  const map = readFileSync(join(projectRoot, written.mapPath), "utf8");
  expect(written.mapPath).toBe(".claude/skills/verify/features/booking-slots.md");
  expect(written.driverPath).toBe("apps/web/src/features/booking-slots/verify.ts");
  expect(map).toContain(`sync: ${headCommit}`);
  expect(map).toContain("`pnpm verify booking-slots page-opens`");
  expect(written.commands).toEqual(["page-opens"]);
});

test("an existing map or driver is never overwritten", () => {
  const options: StarterFeatureMapOptions = {
    feature: "booking-slots",
    route: "/booking-slots",
    role: "member",
  };
  writeStarterFeatureMap(projectRoot, options);

  expect(() => writeStarterFeatureMap(projectRoot, options)).toThrow(
    "apps/web/src/features/booking-slots/verify.ts already exists",
  );
});

test("a Feature folder that does not exist is refused", () => {
  expect(() =>
    writeStarterFeatureMap(projectRoot, { feature: "invoices", route: "/invoices", role: "admin" }),
  ).toThrow("apps/web/src/features/invoices does not exist");
});
