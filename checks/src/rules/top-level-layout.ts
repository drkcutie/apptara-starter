import type { Rule } from "../rule.ts";

const allowedFolders = new Set([
  ".claude",
  ".github",
  ".sqlx",
  "apps",
  "checks",
  "crates",
  "docs",
  "packages",
]);

const allowedFiles = new Set([
  ".dockerignore",
  ".env.example",
  ".gitignore",
  ".mcp.json",
  "CLAUDE.md",
  "Caddyfile",
  "Cargo.lock",
  "Cargo.toml",
  "DESIGN.md",
  "GLOSSARY.md",
  "LICENSE",
  "README.md",
  "biome.json",
  "clippy.toml",
  "compose.dev.yml",
  "compose.prod.yml",
  "compose.yml",
  "eslint.config.ts",
  "deny.toml",
  "eslint.config.ts",
  "package.json",
  "pnpm-lock.yaml",
  "pnpm-workspace.yaml",
  "rust-toolchain.toml",
  "rustfmt.toml",
  "sgconfig.yml",
  "turbo.json",
]);

export const rule: Rule = {
  id: "top-level-layout",
  message:
    "Unexpected top-level files and folders are banned. Use apps/, packages/, crates/, checks/ or docs/ instead, for example packages/<name>/ for shared code.",
  run: (project) => {
    const unexpected = new Set<string>();
    for (const file of project.allFiles) {
      const [topLevel, ...rest] = file.split("/");
      if (topLevel === undefined) {
        continue;
      }
      const isFolder = rest.length > 0;
      const isAllowed = isFolder ? allowedFolders.has(topLevel) : allowedFiles.has(topLevel);
      if (!isAllowed) {
        unexpected.add(isFolder ? `${topLevel}/` : topLevel);
      }
    }
    return [...unexpected].map((location) => ({ location }));
  },
};
