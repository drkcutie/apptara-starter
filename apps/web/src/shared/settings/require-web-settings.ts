import { readWebSettings } from "./read-web-settings";

export function requireWebSettings(): void {
  try {
    readWebSettings();
  } catch (problem) {
    const reason = problem instanceof Error ? problem.message : String(problem);
    process.stderr.write(`The web app cannot start: ${reason}\n`);
    process.exit(1);
  }
}
