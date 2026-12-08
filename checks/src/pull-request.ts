export type PullRequest = {
  title: string;
};

export function readPullRequest(): PullRequest | undefined {
  const title = process.env.PR_TITLE;
  if (title === undefined || title === "") {
    return undefined;
  }
  return { title };
}
