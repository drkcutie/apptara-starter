export function CreatedAt({ createdAt }: { createdAt: string }) {
  return <time dateTime={createdAt}>{createdAt}</time>;
}
