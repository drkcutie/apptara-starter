import { readPullRequest } from "../pull-request.ts";
import type { Rule } from "../rule.ts";

const conventionalTitle =
  /^(feat|fix|docs|style|refactor|perf|test|build|ci|chore|revert)(\([a-z0-9-]+\))?!?: \S.*$/;

export const rule: Rule = {
  id: "pr-title",
  message:
    "PR titles that are not Conventional Commits are banned. Use `<type>(<scope>): <summary>` instead, for example `feat(notes): add note search`.",
  run: () => {
    const pullRequest = readPullRequest();
    if (pullRequest === undefined || conventionalTitle.test(pullRequest.title)) {
      return [];
    }
    return [{ location: `PR title "${pullRequest.title}"` }];
  },
};
