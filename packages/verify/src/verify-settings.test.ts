import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { readVerifySettings } from "./verify-settings.ts";

const emptyRepository = mkdtempSync(join(tmpdir(), "verify-settings-"));

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("readVerifySettings", () => {
  it("reads the web and API URLs without trailing slashes", () => {
    vi.stubEnv("WEB_URL", "http://localhost:3000/");
    vi.stubEnv("VERIFY_API_URL", "http://localhost:8080");

    expect(readVerifySettings(emptyRepository)).toEqual({
      repositoryRoot: emptyRepository,
      webUrl: "http://localhost:3000",
      apiUrl: "http://localhost:8080",
    });
  });

  it("names missing settings the way every app does", () => {
    vi.stubEnv("WEB_URL", "");
    vi.stubEnv("VERIFY_API_URL", "http://localhost:8080");

    expect(() => readVerifySettings(emptyRepository)).toThrow(
      "Missing required settings: WEB_URL. Set them in the environment; .env.example lists every name.",
    );
  });

  it("names a setting that is not a URL", () => {
    vi.stubEnv("WEB_URL", "http://localhost:3000");
    vi.stubEnv("VERIFY_API_URL", "localhost");

    expect(() => readVerifySettings(emptyRepository)).toThrow(
      'VERIFY_API_URL must be the API URL reachable from this machine, such as http://localhost:8080, got "localhost".',
    );
  });
});
