import { chromium } from "playwright";
import type { SignedInRole } from "./index.ts";
import type { LoadedFeature } from "./load-features.ts";
import { readSavedSession, sessionPath, type VerifySettings } from "./verify-settings.ts";

type Finding = {
  check: string;
  problem: string | undefined;
};

const signInPath = "/sign-in";
const signedInRoles: SignedInRole[] = ["admin", "member"];

function describe(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

async function checkAnswers(check: string, url: string, fix: string): Promise<Finding> {
  try {
    await fetch(url, { signal: AbortSignal.timeout(5_000) });
    return { check, problem: undefined };
  } catch (error) {
    return { check, problem: `${describe(error)}. ${fix}` };
  }
}

function checkSession(settings: VerifySettings, role: SignedInRole): Finding {
  const check = `${role} session is saved and unexpired`;
  try {
    const { expiresAt } = readSavedSession(settings, role);
    return expiresAt.getTime() > Date.now()
      ? { check, problem: undefined }
      : { check, problem: `it expired at ${expiresAt.toISOString()}. Run pnpm seed again.` };
  } catch (error) {
    return { check, problem: describe(error) };
  }
}

async function checkFeaturePages(
  settings: VerifySettings,
  features: LoadedFeature[],
): Promise<Finding[]> {
  const browserCheck = "Playwright Chromium launches";
  let browser: Awaited<ReturnType<typeof chromium.launch>>;
  try {
    browser = await chromium.launch();
  } catch (error) {
    return [
      {
        check: browserCheck,
        problem: `${describe(error).split("\n")[0] ?? ""}. Run pnpm --filter @repo/verify exec playwright install chromium.`,
      },
    ];
  }
  try {
    const findings: Finding[] = [{ check: browserCheck, problem: undefined }];
    for (const { name, featureMap } of features) {
      const role = featureMap.role === "visitor" ? undefined : featureMap.role;
      const check = `${name} opens ${featureMap.route} as ${featureMap.role}`;
      try {
        const context = await browser.newContext({
          baseURL: settings.webUrl,
          storageState: role === undefined ? undefined : sessionPath(settings, role),
        });
        const page = await context.newPage();
        const response = await page.goto(featureMap.route);
        const landedOn = new URL(page.url()).pathname;
        const isBounced = role !== undefined && landedOn === signInPath;
        findings.push({
          check,
          problem:
            response === null || !response.ok()
              ? `the page answered ${String(response?.status() ?? "nothing")}. Check the web container logs.`
              : isBounced
                ? "the session was refused and the page sent the browser to sign in. Run pnpm seed again."
                : undefined,
        });
        await context.close();
      } catch (error) {
        findings.push({ check, problem: describe(error).split("\n")[0] });
      }
    }
    return findings;
  } finally {
    await browser.close();
  }
}

export async function runDoctor(
  settings: VerifySettings,
  features: LoadedFeature[],
): Promise<number> {
  const findings = [
    await checkAnswers(
      `web app answers at ${settings.webUrl}`,
      settings.webUrl,
      "Start the stack with docker compose -f compose.yml -f compose.dev.yml up --detach --wait.",
    ),
    await checkAnswers(
      `API answers at ${settings.apiUrl}`,
      settings.apiUrl,
      "Start the stack and check VERIFY_API_URL points at the API port.",
    ),
    ...signedInRoles.map((role) => checkSession(settings, role)),
  ];
  const isReachable = findings.every(({ problem }) => problem === undefined);
  if (isReachable) {
    findings.push(...(await checkFeaturePages(settings, features)));
  }
  for (const { check, problem } of findings) {
    process.stdout.write(problem === undefined ? `ok   ${check}\n` : `FAIL ${check}: ${problem}\n`);
  }
  const isHealthy = findings.every(({ problem }) => problem === undefined);
  process.stdout.write(
    isHealthy
      ? "The stack is worth driving.\n"
      : "The stack is not worth driving yet. Fix the failures above first.\n",
  );
  return isHealthy ? 0 : 1;
}
