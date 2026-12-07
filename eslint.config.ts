import { base, debugOutput, escapeHatches, hackyFixes, skippedTests } from "@repo/eslint-config";
import { defineConfig } from "eslint/config";

export default defineConfig([base, escapeHatches, hackyFixes, debugOutput, skippedTests]);
