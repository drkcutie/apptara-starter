import { existsSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { commandName, type DriverStep, type FeatureMap, isFeatureMap } from "./index.ts";

export type LoadedFeature = {
  name: string;
  driverPath: string;
  featureMap: FeatureMap;
};

export type FeatureCommand = {
  name: string;
  kind: "action" | "invariant";
  step: DriverStep;
};

const appsFolder = "apps";

function driverPaths(repositoryRoot: string): { name: string; driverPath: string }[] {
  const apps = join(repositoryRoot, appsFolder);
  if (!existsSync(apps)) {
    return [];
  }
  return readdirSync(apps).flatMap((app) => {
    const featuresFolder = join(apps, app, "src", "features");
    if (!existsSync(featuresFolder)) {
      return [];
    }
    return readdirSync(featuresFolder)
      .map((name) => ({ name, driverPath: join(featuresFolder, name, "verify.ts") }))
      .filter(({ driverPath }) => existsSync(driverPath));
  });
}

export async function loadFeatures(repositoryRoot: string): Promise<LoadedFeature[]> {
  const features = await Promise.all(
    driverPaths(resolve(repositoryRoot)).map(async ({ name, driverPath }) => {
      const exports: unknown = await import(pathToFileURL(driverPath).href);
      const featureMap =
        typeof exports === "object" && exports !== null
          ? Object.values(exports).find(isFeatureMap)
          : undefined;
      if (featureMap === undefined) {
        throw new Error(`${driverPath} must export the result of defineFeatureMap.`);
      }
      return { name, driverPath, featureMap };
    }),
  );
  return features.sort((left, right) => left.name.localeCompare(right.name));
}

export function listCommands(featureMap: FeatureMap): FeatureCommand[] {
  return [
    ...Object.entries(featureMap.actions).map(
      ([key, step]): FeatureCommand => ({
        name: commandName(key),
        kind: "action",
        step,
      }),
    ),
    ...Object.entries(featureMap.invariants).map(
      ([key, step]): FeatureCommand => ({
        name: commandName(key),
        kind: "invariant",
        step,
      }),
    ),
  ];
}
