import { afterEach, describe, expect, it, vi } from "vitest";
import { logger } from "../src/index";

afterEach(() => {
  vi.restoreAllMocks();
});

function capture(method: "debug" | "info" | "warn" | "error"): () => unknown[] {
  const lines: unknown[] = [];
  vi.spyOn(console, method).mockImplementation((line: unknown) => {
    lines.push(typeof line === "string" ? JSON.parse(line) : line);
  });
  return () => lines;
}

describe("logger", () => {
  it("writes one JSON line with level, message, time and fields", () => {
    const lines = capture("info");

    logger.info("note saved", { noteId: "00000000-0000-4000-8000-000000000001" });

    expect(lines()).toMatchObject([
      {
        level: "info",
        message: "note saved",
        fields: { noteId: "00000000-0000-4000-8000-000000000001" },
      },
    ]);
    expect(JSON.stringify(lines())).toMatch(/"time":"\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z"/);
  });

  it("writes each level to its own console stream", () => {
    const debugLines = capture("debug");
    const warnings = capture("warn");
    const errors = capture("error");

    logger.debug("cache miss");
    logger.warn("slow response", { milliseconds: 1200 });
    logger.error("listing notes failed", { status: 500, isRetryable: false });

    expect(debugLines()).toEqual([expect.objectContaining({ level: "debug", fields: {} })]);
    expect(warnings()).toEqual([
      expect.objectContaining({ level: "warn", fields: { milliseconds: 1200 } }),
    ]);
    expect(errors()).toEqual([
      expect.objectContaining({ level: "error", fields: { status: 500, isRetryable: false } }),
    ]);
  });
});
