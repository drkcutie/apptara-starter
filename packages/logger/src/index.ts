export type LogFields = Record<string, string | number | boolean | null>;

type LogLevel = "debug" | "info" | "warn" | "error";

function write(level: LogLevel, message: string, fields: LogFields): void {
  const line = JSON.stringify({ level, message, time: new Date().toISOString(), fields });
  console[level](line);
}

export const logger = {
  debug: (message: string, fields: LogFields = {}) => {
    write("debug", message, fields);
  },
  info: (message: string, fields: LogFields = {}) => {
    write("info", message, fields);
  },
  warn: (message: string, fields: LogFields = {}) => {
    write("warn", message, fields);
  },
  error: (message: string, fields: LogFields = {}) => {
    write("error", message, fields);
  },
};
