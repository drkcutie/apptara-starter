import { describe, expect, it } from "vitest";
import { z } from "zod";
import { readSettings } from "./read-settings";

const webSettings = z.object({
  API_URL: z.url().describe("a URL such as http://localhost:8080"),
  AUTH_SIGN_IN_URL: z.url().describe("a URL such as http://localhost:8081/token"),
});

describe("readSettings", () => {
  it("returns every setting when all are present", () => {
    const settings = readSettings(webSettings, {
      API_URL: "http://localhost:8080",
      AUTH_SIGN_IN_URL: "http://localhost:8081/token",
    });

    expect(settings).toEqual({
      API_URL: "http://localhost:8080",
      AUTH_SIGN_IN_URL: "http://localhost:8081/token",
    });
  });

  it("names every missing or blank setting in one message", () => {
    expect(() => readSettings(webSettings, { AUTH_SIGN_IN_URL: "  " })).toThrow(
      "Missing required settings: API_URL, AUTH_SIGN_IN_URL. Set them in the environment; .env.example lists every name.",
    );
  });

  it("names a setting whose value has the wrong shape", () => {
    expect(() =>
      readSettings(webSettings, {
        API_URL: "localhost",
        AUTH_SIGN_IN_URL: "http://localhost:8081/token",
      }),
    ).toThrow('API_URL must be a URL such as http://localhost:8080, got "localhost".');
  });
});
