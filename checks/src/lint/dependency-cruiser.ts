import { join } from "node:path";
import { cruise } from "dependency-cruiser";
import type { ICruiseResult } from "dependency-cruiser";
import { boundaryMessages, config, importAliases } from "../../dependency-cruiser/config.ts";
import { isTypeScriptSource } from "../boundaries.ts";
import type { Project } from "../project.ts";
import type { LintFinding } from "../rule.ts";

const cruisedFolders = new Set(["apps", "packages"]);
const graphsByRoot = new Map<string, Promise<ICruiseResult | undefined>>();

function isCruiseResult(value: unknown): value is ICruiseResult {
  return typeof value === "object" && value !== null && "modules" in value && "summary" in value;
}

async function runCruise(project: Project): Promise<ICruiseResult | undefined> {
  const files = project.files.filter(
    (file) => cruisedFolders.has(file.split("/")[0] ?? "") && isTypeScriptSource(file),
  );
  if (files.length === 0) {
    return undefined;
  }
  const alias = Object.fromEntries(
    Object.entries(importAliases).map(([name, folder]) => [name, join(project.root, folder)]),
  );
  const { output } = await cruise(
    files,
    {
      ...config.options,
      baseDir: project.root,
      ruleSet: { forbidden: config.forbidden },
      validate: true,
    },
    { bustTheCache: true, alias },
  );
  if (!isCruiseResult(output)) {
    throw new Error("dependency-cruiser returned an unexpected result.");
  }
  return output;
}

export function cruiseProject(project: Project): Promise<ICruiseResult | undefined> {
  const cached = graphsByRoot.get(project.root);
  if (cached !== undefined) {
    return cached;
  }
  const pendingGraph = runCruise(project);
  graphsByRoot.set(project.root, pendingGraph);
  return pendingGraph;
}

function messageOf(ruleName: string): string {
  const messages: Record<string, string> = boundaryMessages;
  return messages[ruleName] ?? "";
}

export async function runDependencyCruiser(project: Project): Promise<LintFinding[]> {
  const graph = await cruiseProject(project);
  const findings = (graph?.summary.violations ?? []).map(
    (violation): LintFinding => ({
      tool: "dependency-cruiser",
      code: violation.rule.name,
      text: messageOf(violation.rule.name),
      location: `${violation.from} imports ${violation.unresolvedTo ?? violation.to}`,
    }),
  );
  return [...new Map(findings.map((finding) => [JSON.stringify(finding), finding])).values()];
}
