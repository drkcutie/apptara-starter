declare module "@playwright/test" {
  type TestBody = () => Promise<void>;
  type TestFunction = ((name: string, body: TestBody) => void) & {
    fixme: (name: string, body: TestBody) => void;
    skip: (name: string, body: TestBody) => void;
  };
  export const test: TestFunction;
}
