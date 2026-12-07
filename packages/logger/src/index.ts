export type LogFields = Record<string, string | number | boolean | null>;

export type LogLevel = "debug" | "info" | "warn" | "error";

export function log(level: LogLevel, message: string, fields: LogFields = {}): void {
  const line = JSON.stringify({ level, message, time: new Date().toISOString(), fields });
  console[level](line);
}
