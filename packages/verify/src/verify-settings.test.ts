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
      "WEB_URL must be the web app URL, such as http://localhost:3000. Set them in the environment; .env.example lists every name.",
    );
  });
});
