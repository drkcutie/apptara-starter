import { boundaryMessages } from "../../dependency-cruiser/config.ts";
import { lintCodes, lintRule } from "../lint/findings.ts";

const id = "shared-helper-imports";

export const rule = lintRule({
  id,
  message: boundaryMessages[id],
  claims: lintCodes("dependency-cruiser", [id]),
});
