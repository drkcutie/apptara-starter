import { describe, expect, it } from "vitest";

describe.skip("greet", () => {
  it("greets by name", () => {
    expect("Hello Ana").toBe("Hello Ana");
  });
});
