import { readPullRequest } from "../pull-request.ts";
import type { Rule } from "../rule.ts";

const fixTitle = /^fix(\([a-z0-9-]+\))?!?:/;
const testFileName = /\.(test|spec)\.[cm]?[jt]sx?$/;
const testFolders = new Set(["test", "tests", "__tests__", "e2e"]);
const checkFolders = ["checks/", "packages/eslint-config/"];
const checkFiles = new Set(["clippy.toml", "sgconfig.yml"]);

function changesTestOrCheck(file: string): boolean {
  const segments = file.split("/");
  const fileName = segments.at(-1) ?? "";
  return (
    testFileName.test(fileName) ||
    segments.slice(0, -1).some((segment) => testFolders.has(segment)) ||
    checkFolders.some((folder) => file.startsWith(folder)) ||
    checkFiles.has(file)
  );
}

export const rule: Rule = {
  id: "fix-needs-test",
  message:
    "Fix PRs without a test or check change are banned. Use a test that fails without the fix instead, for example a case in a `*.test.ts` file, `apps/api/tests/` or `checks/samples/`.",
  run: () => {
    const pullRequest = readPullRequest();
    if (
      pullRequest === undefined ||
      !fixTitle.test(pullRequest.title) ||
      pullRequest.changedFiles.some(changesTestOrCheck)
    ) {
      return [];
    }
    return [{ location: `PR "${pullRequest.title}"` }];
  },
};
