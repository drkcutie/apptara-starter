export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME !== "edge") {
    const { requireWebSettings } = await import("./shared/settings/require-web-settings");
    requireWebSettings();
  }
}
