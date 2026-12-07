import type { Page } from "playwright";

export type SignedInRole = "admin" | "member";

export type Role = SignedInRole | "visitor";

export type TestAccount = {
  email: string;
  password: string;
};

export type DriverContext = {
  page: Page;
  readApi: (path: string) => Promise<string>;
  expectApiToContain: (path: string, text: string) => Promise<void>;
  expectApiNotToContain: (path: string, text: string) => Promise<void>;
  testAccount: (role: SignedInRole) => TestAccount;
  uniqueText: (prefix: string) => string;
};

export type DriverStep = (context: DriverContext) => Promise<void>;

export type FeatureMapDefinition = {
  summary: string;
  route: `/${string}`;
  role: Role;
  actions: Record<string, DriverStep>;
  invariants: Record<string, DriverStep>;
};

export type FeatureMap = FeatureMapDefinition & {
  kind: "feature-map";
};

export function defineFeatureMap(definition: FeatureMapDefinition): FeatureMap {
  return { ...definition, kind: "feature-map" };
}

export function isFeatureMap(value: unknown): value is FeatureMap {
  return (
    typeof value === "object" &&
    value !== null &&
    "kind" in value &&
    value.kind === "feature-map" &&
    "actions" in value &&
    "invariants" in value
  );
}

export function commandName(key: string): string {
  return key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
}
