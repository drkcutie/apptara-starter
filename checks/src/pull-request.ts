export type PullRequest = {
  title: string;
  changedFiles: string[];
};

export function readPullRequest(): PullRequest | undefined {
  const title = process.env.PR_TITLE;
  if (title === undefined || title === "") {
    return undefined;
  }
  const changedFiles = (process.env.PR_CHANGED_FILES ?? "")
    .split("\n")
    .map((file) => file.trim())
    .filter((file) => file !== "");
  return { title, changedFiles };
}
