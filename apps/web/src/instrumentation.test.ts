import { afterEach, describe, expect, it, vi } from "vitest";
import { register } from "./instrumentation";

class ExitRequested extends Error {}

function watchStartup() {
  const exit = vi.spyOn(process, "exit").mockImplementation(() => {
    throw new ExitRequested();
  });
  const stderr = vi.spyOn(process.stderr, "write").mockImplementation(() => true);
  return { exit, stderr };
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("register", () => {
  it("exits with a clear message when a required setting is missing", async () => {
    const { exit, stderr } = watchStartup();
    vi.stubEnv("API_URL", "http://localhost:8080");
    vi.stubEnv("AUTH_SIGN_IN_URL", "");

    await expect(register()).rejects.toThrow(ExitRequested);

    expect(exit).toHaveBeenCalledWith(1);
    expect(stderr).toHaveBeenCalledWith(
      "The web app cannot start: AUTH_SIGN_IN_URL must be a URL such as http://localhost:8081/token. Set them in the environment; .env.example lists every name.\n",
    );
  });

  it("starts when every required setting is present", async () => {
    const { exit } = watchStartup();
    vi.stubEnv("API_URL", "http://localhost:8080");
    vi.stubEnv("AUTH_SIGN_IN_URL", "http://localhost:8081/token");

    await register();

    expect(exit).not.toHaveBeenCalled();
  });
});
