const listedRootFiles = new Set(["README.md", "CLAUDE.md", "GLOSSARY.md", "DESIGN.md"]);
const listedPatterns = [
  /^docs\/proposals\.md$/,
  /^docs\/adr\/[^/]+\.md$/,
  /^docs\/agents\/[^/]+\.md$/,
  /^\.claude\/.+\.md$/,
  /^apps\/web\/src\/features\/[^/]+\/[^/]+\.md$/,
];

export function isMarkdown(file: string): boolean {
  return file.toLowerCase().endsWith(".md");
}

export function isListedMarkdown(file: string): boolean {
  return listedRootFiles.has(file) || listedPatterns.some((pattern) => pattern.test(file));
}
