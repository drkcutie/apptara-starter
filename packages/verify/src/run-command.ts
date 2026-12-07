import { randomBytes } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright";
import type { DriverContext, FeatureMap, SignedInRole } from "./index.ts";
import type { FeatureCommand } from "./load-features.ts";
import {
  readSavedSession,
  readTestAccount,
  sessionPath,
  type VerifySettings,
} from "./verify-settings.ts";

export const artifactsFolder = "artifacts";

export type EvidenceFiles = {
  folder: string;
  screenshot: string;
  accessibilitySnapshot: string;
  apiState: string;
  trace: string;
};

export type CommandOutcome = {
  evidence: EvidenceFiles;
  failure: string | undefined;
};

type ApiRead = {
  path: string;
  status: number;
  body: unknown;
};

const stepTimeoutMilliseconds = 10_000;

function evidenceFiles(settings: VerifySettings, feature: string, command: string): EvidenceFiles {
  const startedAt = new Date().toISOString().replaceAll(":", "-");
  const folder = join(settings.repositoryRoot, artifactsFolder, feature, command, startedAt);
  mkdirSync(folder, { recursive: true });
  return {
    folder,
    screenshot: join(folder, "screenshot.png"),
    accessibilitySnapshot: join(folder, "accessibility.yaml"),
    apiState: join(folder, "api-state.json"),
    trace: join(folder, "trace.zip"),
  };
}

function parseBody(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

function createApiReader(settings: VerifySettings, role: FeatureMap["role"], reads: ApiRead[]) {
  return async (path: string): Promise<string> => {
    if (role === "visitor") {
      throw new Error(
        "A visitor has no session to read the API with. Give the Feature a signed-in role.",
      );
    }
    const { token } = readSavedSession(settings, role);
    const response = await fetch(`${settings.apiUrl}${path}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const text = await response.text();
    reads.push({ path, status: response.status, body: parseBody(text) });
    if (!response.ok) {
      throw new Error(`GET ${path} answered ${String(response.status)}: ${text}`);
    }
    return text;
  };
}

function signedInRole(role: FeatureMap["role"]): SignedInRole | undefined {
  return role === "visitor" ? undefined : role;
}

export async function runCommand(
  settings: VerifySettings,
  feature: string,
  featureMap: FeatureMap,
  command: FeatureCommand,
): Promise<CommandOutcome> {
  const evidence = evidenceFiles(settings, feature, command.name);
  const apiReads: ApiRead[] = [];
  const role = signedInRole(featureMap.role);
  const browser = await chromium.launch();
  try {
    const browserContext = await browser.newContext({
      baseURL: settings.webUrl,
      storageState: role === undefined ? undefined : sessionPath(settings, role),
    });
    await browserContext.tracing.start({ screenshots: true, snapshots: true });
    const page = await browserContext.newPage();
    page.setDefaultTimeout(stepTimeoutMilliseconds);
    const readApi = createApiReader(settings, featureMap.role, apiReads);
    const context: DriverContext = {
      page,
      readApi,
      expectApiToContain: async (path, text) => {
        if (!(await readApi(path)).includes(text)) {
          throw new Error(`GET ${path} does not contain "${text}".`);
        }
      },
      expectApiNotToContain: async (path, text) => {
        if ((await readApi(path)).includes(text)) {
          throw new Error(`GET ${path} still contains "${text}".`);
        }
      },
      testAccount: readTestAccount,
      uniqueText: (prefix) => `${prefix} ${randomBytes(4).toString("hex")}`,
    };
    let failure: string | undefined;
    try {
      await page.goto(featureMap.route);
      await command.step(context);
    } catch (error) {
      failure = error instanceof Error ? error.message : String(error);
    }
    await page.screenshot({ path: evidence.screenshot, fullPage: true });
    writeFileSync(evidence.accessibilitySnapshot, `${await page.locator("body").ariaSnapshot()}\n`);
    writeFileSync(evidence.apiState, `${JSON.stringify(apiReads, null, 2)}\n`);
    await browserContext.tracing.stop({ path: evidence.trace });
    if (failure !== undefined) {
      writeFileSync(join(evidence.folder, "failure.txt"), `${failure}\n`);
    }
    return { evidence, failure };
  } finally {
    await browser.close();
  }
}
