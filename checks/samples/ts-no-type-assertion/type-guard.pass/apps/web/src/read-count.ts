export const fallbackCounts = [0, 1] as const;

export function readCount(raw: unknown): number {
  return typeof raw === "number" ? raw : fallbackCounts[0];
}
