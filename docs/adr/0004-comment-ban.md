# Code comments are banned except `external: <url>`

TypeScript, Rust and SQL may contain no comments except a single `// external: <url>` (`-- external: <url>` in SQL) pointing at an upstream constraint; doc comments are banned too, and API descriptions live in utoipa attributes. Agents use comments to justify Hacky fixes and Escape hatches, and comments go stale silently, while names, types, checks and tests cannot drift from the code. Allowing "good" comments was rejected because no check can tell a good comment from a justification.

## Consequences

- The `comments` rule in `pnpm check` enforces it; config formats (YAML, TOML) keep their comments.
- Generated code is stripped of comments: regenerate the API client only through `pnpm turbo run generate`.
- Context a comment would have held goes into a name, a test, an ADR or the PR description.
