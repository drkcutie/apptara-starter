import { createEnv } from "@t3-oss/env-core";
import { z } from "zod";

export function readWebSettings() {
  return createEnv({
    server: {
      API_URL: z.url({ error: "must be a URL such as http://localhost:8080" }),
      AUTH_SIGN_IN_URL: z.url({ error: "must be a URL such as http://localhost:8081/token" }),
    },
    runtimeEnv: process.env,
    isServer: true,
    emptyStringAsUndefined: true,
    onValidationError: (issues) => {
      const problems = issues.map(({ path = [], message }) => {
        const names = path.map((segment) =>
          typeof segment === "object" ? String(segment.key) : String(segment),
        );
        return `${names.join(".")} ${message}`;
      });
      throw new Error(
        `${problems.join(". ")}. Set them in the environment; .env.example lists every name.`,
      );
    },
  });
}
