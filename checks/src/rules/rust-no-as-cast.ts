import { lintCodes, lintRule } from "../lint/findings.ts";

export const rule = lintRule({
  id: "rust-no-as-cast",
  message:
    "`as` casts are banned. Use `From`/`Into` for lossless conversions or `TryFrom` with `?` (`u32::try_from(count)?`) instead.",
  claims: lintCodes("clippy", ["clippy::as_conversions"]),
});
