import { readFeatureDriver } from "../feature-drivers.ts";
import { listWebFeatures, readFeatureMap } from "../feature-maps.ts";
import type { Rule } from "../rule.ts";

const verifyCommand = /^pnpm verify (\S+)(?: (\S+))?$/;
const standaloneCommands = new Set(["doctor"]);

function codeIn(markdown: string): string[] {
  const code: string[] = [];
  let isInsideFence = false;
  for (const line of markdown.split("\n")) {
    if (line.trimStart().startsWith("```")) {
      isInsideFence = !isInsideFence;
    } else if (isInsideFence) {
      if (line.trim() !== "") {
        code.push(line.trim());
      }
    } else {
      code.push(...[...line.matchAll(/`([^`]+)`/g)].flatMap(([, span]) => (span ? [span] : [])));
    }
  }
  return code;
}

export const rule: Rule = {
  id: "feature-map-commands",
  message:
    "Feature map commands the driver lacks, driver actions or Invariants the map does not mention, and raw selectors in Feature maps are banned. Use `pnpm verify <feature> <action>` commands that match the actions and invariants passed to defineFeatureMap in verify.ts instead.",
  run: (project) => {
    const features = listWebFeatures(project).filter(({ mapPath }) =>
      project.files.includes(mapPath),
    );
    const commandsByFeature = new Map<string, Set<string>>();
    const problems: string[] = [];
    for (const feature of features) {
      const driver = readFeatureDriver(project, feature.root);
      if (driver.commands === undefined) {
        problems.push(`${driver.path} does not call defineFeatureMap with an object literal`);
      }
      commandsByFeature.set(feature.name, new Set(driver.commands ?? []));
    }
    for (const feature of features) {
      const featureMap = readFeatureMap(project, feature.mapPath);
      const mentioned = new Set<string>();
      for (const code of codeIn(featureMap.text)) {
        const [, target = "", command] = verifyCommand.exec(code) ?? [];
        if (command === undefined && standaloneCommands.has(target)) {
          continue;
        }
        if (command === undefined || !commandsByFeature.get(target)?.has(command)) {
          if (code.startsWith("pnpm verify")) {
            problems.push(`${feature.mapPath} names \`${code}\`, which no driver defines`);
          }
          continue;
        }
        if (target === feature.name) {
          mentioned.add(command);
        }
      }
      for (const command of commandsByFeature.get(feature.name) ?? []) {
        if (!mentioned.has(command)) {
          problems.push(
            `${feature.mapPath} never mentions \`pnpm verify ${feature.name} ${command}\``,
          );
        }
      }
      for (const code of codeIn(featureMap.sectionBodies.get("Driving it") ?? "")) {
        if (!code.startsWith("pnpm verify ")) {
          problems.push(`${feature.mapPath} drives with \`${code}\` instead of a driver command`);
        }
      }
    }
    return problems.map((location) => ({ location }));
  },
};
