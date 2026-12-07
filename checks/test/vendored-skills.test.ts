import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, expect, test } from "vitest";

const repositoryRoot = fileURLToPath(new URL("../../", import.meta.url));
const pstackPatch = join(repositoryRoot, ".claude/vendor/pstack/claude-skills-path.patch");
const pstackFolders = [
  "docs/harness",
  "skills/create-verification-skill",
  "skills/maintain-verification-skill",
  "skills/create-formal-verification-skill",
  "skills/maintain-formal-verification-skill",
];
const patchedFiles = [
  "skills/create-verification-skill/SKILL.md",
  "skills/maintain-verification-skill/SKILL.md",
];

let freshCopy = "";

function applyPatch(...options: string[]) {
  return spawnSync("git", ["apply", ...options, pstackPatch], {
    cwd: freshCopy,
    encoding: "utf8",
  });
}

beforeEach(() => {
  freshCopy = mkdtempSync(join(tmpdir(), "pstack-"));
  for (const folder of pstackFolders) {
    cpSync(join(repositoryRoot, ".claude", folder), join(freshCopy, folder), { recursive: true });
  }
});

afterEach(() => {
  rmSync(freshCopy, { recursive: true, force: true });
});

test("every vendored path exists", () => {
  const vendored: unknown = JSON.parse(
    readFileSync(join(repositoryRoot, "checks/vendored.json"), "utf8"),
  );

  expect(Array.isArray(vendored)).toBe(true);
  for (const path of Array.isArray(vendored) ? vendored : []) {
    expect(existsSync(join(repositoryRoot, String(path))), String(path)).toBe(true);
  }
});

test("the recorded pstack patch reapplies cleanly to an unpatched copy", () => {
  expect(applyPatch("--reverse").stderr).toBe("");
  const unpatched = readFileSync(join(freshCopy, patchedFiles[0] ?? ""), "utf8");
  expect(unpatched).toContain(".cursor/skills/verify-<app>/");

  const reapplied = applyPatch();

  expect(reapplied.stderr).toBe("");
  expect(reapplied.status).toBe(0);
  for (const file of patchedFiles) {
    expect(readFileSync(join(freshCopy, file), "utf8")).toBe(
      readFileSync(join(repositoryRoot, ".claude", file), "utf8"),
    );
  }
});

test("the patched pstack skills point at the verify skill", () => {
  for (const file of patchedFiles) {
    const skill = readFileSync(join(repositoryRoot, ".claude", file), "utf8");
    expect(skill).not.toContain(".cursor/skills/");
    expect(skill).toContain(".claude/skills/verify/");
  }
});

test("every project skill has frontmatter naming its folder", () => {
  const skillsFolder = join(repositoryRoot, ".claude/skills");
  const skillNames = readdirSync(skillsFolder).filter((name) =>
    existsSync(join(skillsFolder, name, "SKILL.md")),
  );

  expect(skillNames).toEqual(
    expect.arrayContaining([
      "verify",
      "add-feature-map",
      "maintain-feature-map",
      "create-verification-skill",
      "maintain-verification-skill",
      "create-formal-verification-skill",
      "maintain-formal-verification-skill",
      "impeccable",
      "tech-decisions",
    ]),
  );
  for (const name of skillNames) {
    const skill = readFileSync(join(skillsFolder, name, "SKILL.md"), "utf8");
    const frontmatter = /^---\n([\s\S]*?)\n---\n/.exec(skill)?.[1] ?? "";
    expect(frontmatter, name).toMatch(new RegExp(`^name: ${name}$`, "m"));
    expect(frontmatter, name).toMatch(/^description: .+$/m);
  }
});
