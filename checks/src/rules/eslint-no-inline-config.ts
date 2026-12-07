import { lintRule } from "../lint/findings.ts";

export const rule = lintRule({
  id: "eslint-no-inline-config",
  message:
    "Inline ESLint configuration comments such as `eslint-disable` are banned. Use code that satisfies the rule instead; rules change only in eslint.config.ts with review.",
  claims: (finding) =>
    finding.tool === "eslint" && finding.code === null && finding.text.includes("'noInlineConfig'"),
});
