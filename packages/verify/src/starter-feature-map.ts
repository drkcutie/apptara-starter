import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import type { Role } from "./index.ts";

export type StarterFeatureMapOptions = {
  feature: string;
  route: `/${string}`;
  role: Role;
};

export type StarterFeatureMap = {
  mapPath: string;
  driverPath: string;
  commands: string[];
};

const featureName = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/;
const starterCommand = "page-opens";

function camelCase(kebabName: string): string {
  return kebabName.replace(/-([a-z0-9])/g, (dashAndLetter) => dashAndLetter.slice(1).toUpperCase());
}

function title(kebabName: string): string {
  const words = kebabName.replaceAll("-", " ");
  return `${words.charAt(0).toUpperCase()}${words.slice(1)}`;
}

function currentCommit(root: string): string {
  const revision = spawnSync("git", ["rev-parse", "--short", "HEAD"], {
    cwd: root,
    encoding: "utf8",
  });
  const commit = revision.stdout.trim();
  if (revision.status !== 0 || commit === "") {
    throw new Error(`Could not read the current commit in ${root}: ${revision.stderr.trim()}`);
  }
  return commit;
}

function actingAs(role: Role): string {
  return role === "visitor" ? "a signed-out visitor" : `the seeded ${role} account`;
}

function starterDriver({ feature, route, role }: StarterFeatureMapOptions): string {
  return [
    'import { defineFeatureMap } from "@repo/verify";',
    "",
    `export const ${camelCase(feature)}FeatureMap = defineFeatureMap({`,
    `  summary: ${JSON.stringify(`${title(feature)} opens for ${actingAs(role)}.`)},`,
    `  route: ${JSON.stringify(route)},`,
    `  role: ${JSON.stringify(role)},`,
    "  actions: {},",
    "  invariants: {",
    "    pageOpens: async ({ page }) => {",
    '      await page.getByRole("heading", { level: 1 }).waitFor();',
    "    },",
    "  },",
    "});",
    "",
  ].join("\n");
}

function starterMap(
  { feature, route, role }: StarterFeatureMapOptions,
  syncCommit: string,
): string {
  return [
    `# ${title(feature)}`,
    "",
    `sync: ${syncCommit}`,
    "",
    `${title(feature)} as ${actingAs(role)} sees it at \`${route}\`.`,
    "",
    "## Sub-features",
    "",
    `- **Page**: \`${route}\` opens with a top-level heading.`,
    "",
    "## How to get to it (user POV)",
    "",
    `Open \`${route}\` as ${actingAs(role)}.`,
    "",
    "## Driving it",
    "",
    `The driver acts as ${actingAs(role)} and starts on ${route}.`,
    "",
    "Invariants:",
    "",
    `- \`pnpm verify ${feature} ${starterCommand}\`: the page shows its top-level heading.`,
    "",
    "## Gotchas",
    "",
    "- None found yet.",
    "",
  ].join("\n");
}

export function writeStarterFeatureMap(
  root: string,
  options: StarterFeatureMapOptions,
): StarterFeatureMap {
  const { feature } = options;
  if (!featureName.test(feature)) {
    throw new Error(`${feature} is not a kebab-case Feature name, such as booking-slots.`);
  }
  const featureFolder = `apps/web/src/features/${feature}`;
  if (!existsSync(join(root, featureFolder))) {
    throw new Error(`${featureFolder} does not exist. Create the Feature before its map.`);
  }
  const driverPath = `${featureFolder}/verify.ts`;
  const mapPath = `.claude/skills/verify/features/${feature}.md`;
  for (const path of [driverPath, mapPath]) {
    if (existsSync(join(root, path))) {
      throw new Error(`${path} already exists. Edit it instead of starting over.`);
    }
  }
  const files: [string, string][] = [
    [driverPath, starterDriver(options)],
    [mapPath, starterMap(options, currentCommit(root))],
  ];
  for (const [path, contents] of files) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), contents);
  }
  return { mapPath, driverPath, commands: [starterCommand] };
}
