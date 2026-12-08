import type { Project } from "../project.ts";
import type { LintFinding, LintTool, Rule } from "../rule.ts";
import { runAstGrep } from "./ast-grep.ts";
import { runClippy } from "./clippy.ts";
import { runDependencyCruiser } from "./dependency-cruiser.ts";
import { runEslint } from "./eslint.ts";

type Claim = (finding: LintFinding) => boolean;

const findingsByRoot = new Map<string, Promise<LintFinding[]>>();

async function runAllTools(project: Project): Promise<LintFinding[]> {
  const eslintFindings = await runEslint(project);
  const importFindings = await runDependencyCruiser(project);
  return [...eslintFindings, ...importFindings, ...runClippy(project), ...runAstGrep(project)];
}

export function findLintFindings(project: Project): Promise<LintFinding[]> {
  const cached = findingsByRoot.get(project.root);
  if (cached !== undefined) {
    return cached;
  }
  const findings = runAllTools(project);
  findingsByRoot.set(project.root, findings);
  return findings;
}

export function lintCodes(tool: LintTool, codes: string[]): Claim {
  return (finding) => finding.tool === tool && codes.includes(finding.code ?? "");
}

export function lintCodeWithText(tool: LintTool, code: string, text: string): Claim {
  return (finding) => finding.tool === tool && finding.code === code && finding.text.includes(text);
}

export function anyClaim(...claims: Claim[]): Claim {
  return (finding) => claims.some((claim) => claim(finding));
}

export function lintRule(rule: { id: string; message: string; claims: Claim }): Rule {
  return {
    ...rule,
    run: async (project) =>
      (await findLintFindings(project))
        .filter(rule.claims)
        .map((finding) => ({ location: finding.location })),
  };
}
