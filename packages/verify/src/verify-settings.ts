import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { z } from "zod";
import type { SignedInRole, TestAccount } from "./index.ts";

export type VerifySettings = {
  repositoryRoot: string;
  webUrl: string;
  apiUrl: string;
};

const localSettingsFile = ".env.local";
const sessionsFolder = "playwright/.auth";
const sessionCookieName = "session";

const sessionSchema = z.object({
  cookies: z.array(z.object({ name: z.string(), value: z.string(), expires: z.number() })),
});

const urlDescriptions: Record<string, string> = {
  WEB_URL: "the web app URL, such as http://localhost:3000",
  VERIFY_API_URL: "the API URL reachable from this machine, such as http://localhost:8080",
};

const urlSettingsSchema = z.object({ WEB_URL: z.url(), VERIFY_API_URL: z.url() });

export function readVerifySettings(repositoryRoot: string): VerifySettings {
  const localSettings = join(repositoryRoot, localSettingsFile);
  if (existsSync(localSettings)) {
    process.loadEnvFile(localSettings);
  }
  const parsed = urlSettingsSchema.safeParse(process.env);
  if (!parsed.success) {
    const problems = parsed.error.issues.map((issue) => {
      const name = String(issue.path[0]);
      return `${name} must be ${urlDescriptions[name] ?? "a URL"}, got "${process.env[name] ?? ""}"`;
    });
    throw new Error(
      `${problems.join(". ")}. Set them in the environment or ${localSettingsFile}; .env.example lists every name.`,
    );
  }
  return {
    repositoryRoot,
    webUrl: parsed.data.WEB_URL.replace(/\/+$/, ""),
    apiUrl: parsed.data.VERIFY_API_URL.replace(/\/+$/, ""),
  };
}

export function sessionPath(settings: VerifySettings, role: SignedInRole): string {
  return join(settings.repositoryRoot, sessionsFolder, `${role}.json`);
}

export type SavedSession = {
  token: string;
  expiresAt: Date;
};

export function readSavedSession(settings: VerifySettings, role: SignedInRole): SavedSession {
  const path = sessionPath(settings, role);
  if (!existsSync(path)) {
    throw new Error(
      `${path} does not exist. Run pnpm seed with the stack up to save the ${role} session.`,
    );
  }
  const session = sessionSchema.parse(JSON.parse(readFileSync(path, "utf8")));
  const cookie = session.cookies.find(({ name }) => name === sessionCookieName);
  if (cookie === undefined) {
    throw new Error(`${path} has no ${sessionCookieName} cookie. Run pnpm seed again.`);
  }
  return { token: cookie.value, expiresAt: new Date(cookie.expires * 1000) };
}

export function readTestAccount(role: SignedInRole): TestAccount {
  const name = `SEED_${role.toUpperCase()}_PASSWORD`;
  const password = process.env[name];
  if (password === undefined || password.trim() === "") {
    throw new Error(
      `${name} is not set. Set it to the password pnpm seed used for ${role}@test.local.`,
    );
  }
  return { email: `${role}@test.local`, password };
}
