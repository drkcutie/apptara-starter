import { readSettings } from "@repo/env";
import { z } from "zod";

const webSettingsSchema = z.object({
  API_URL: z.url().describe("a URL such as http://localhost:8080"),
  AUTH_SIGN_IN_URL: z.url().describe("a URL such as http://localhost:8081/token"),
});

export type WebSettings = z.output<typeof webSettingsSchema>;

export function readWebSettings(): WebSettings {
  return readSettings(webSettingsSchema, process.env);
}
