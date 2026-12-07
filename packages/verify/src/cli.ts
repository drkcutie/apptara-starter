import { relative } from "node:path";
import { fileURLToPath } from "node:url";
import { runDoctor } from "./doctor.ts";
import { listCommands, loadFeatures } from "./load-features.ts";
import type { Role } from "./index.ts";
import { runCommand } from "./run-command.ts";
import { writeStarterFeatureMap } from "./starter-feature-map.ts";
import { readVerifySettings } from "./verify-settings.ts";

const usage = [
  "Usage:",
  "  pnpm verify <feature> <command>   run one driver action or Invariant against the running stack",
  "  pnpm verify doctor                report whether the stack is worth driving",
  "  pnpm verify add-feature-map <feature> <route> <role>",
  "                                    write a starter Feature map and driver for a new Feature",
].join("\n");

const roles: Role[] = ["admin", "member", "visitor"];

function isRole(value: string | undefined): value is Role {
  return roles.some((role) => role === value);
}

function isRoute(value: string | undefined): value is `/${string}` {
  return value?.startsWith("/") === true;
}

function addFeatureMap([feature, route, role]: string[]): number {
  if (feature === undefined || !isRoute(route) || !isRole(role)) {
    process.stderr.write(
      `${usage}\nadd-feature-map needs a Feature name, a route starting with / and a role of admin, member or visitor.\n`,
    );
    return 1;
  }
  const written = writeStarterFeatureMap(root, { feature, route, role });
  process.stdout.write(
    [
      `Wrote ${written.driverPath}`,
      `Wrote ${written.mapPath}`,
      ...written.commands.map((command) => `Run it once: pnpm verify ${feature} ${command}`),
      "",
    ].join("\n"),
  );
  return 0;
}

const root = fileURLToPath(new URL("../../../", import.meta.url));

async function main(commandLine: string[]): Promise<number> {
  const [featureName, commandName] = commandLine;
  if (featureName === "add-feature-map") {
    return addFeatureMap(commandLine.slice(1));
  }
  if (featureName === "doctor" && commandName === undefined) {
    return runDoctor(readVerifySettings(root), await loadFeatures(root));
  }
  if (featureName === undefined || commandName === undefined) {
    process.stderr.write(`${usage}\n`);
    return 1;
  }
  const features = await loadFeatures(root);
  const feature = features.find(({ name }) => name === featureName);
  if (feature === undefined) {
    process.stderr.write(
      `No Feature named ${featureName} has a driver. Features with drivers: ${features.map(({ name }) => name).join(", ")}.\n`,
    );
    return 1;
  }
  const commands = listCommands(feature.featureMap);
  const command = commands.find(({ name }) => name === commandName);
  if (command === undefined) {
    process.stderr.write(
      `${featureName} has no command ${commandName}. Commands: ${commands.map(({ name }) => name).join(", ")}.\n`,
    );
    return 1;
  }
  const settings = readVerifySettings(root);
  const outcome = await runCommand(settings, feature.name, feature.featureMap, command);
  const evidence = relative(root, outcome.evidence.folder);
  if (outcome.failure !== undefined) {
    process.stderr.write(
      `FAIL ${featureName} ${commandName}: ${outcome.failure}\nEvidence: ${evidence}\n`,
    );
    return 1;
  }
  process.stdout.write(
    `ok ${featureName} ${commandName} (${command.kind})\nEvidence: ${evidence}\n`,
  );
  return 0;
}

try {
  process.exitCode = await main(process.argv.slice(2));
} catch (error) {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 1;
}
