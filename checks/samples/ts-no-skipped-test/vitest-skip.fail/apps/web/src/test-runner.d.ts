declare module "vitest" {
  type TestBody = () => void;
  type TestFunction = ((name: string, body: TestBody) => void) & {
    skip: (name: string, body: TestBody) => void;
    todo: (name: string) => void;
  };
  export const it: TestFunction;
  export const describe: TestFunction;
  export function expect(actual: unknown): { toBe: (expected: unknown) => void };
}
