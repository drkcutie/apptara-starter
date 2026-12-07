export function CreatedAt({ createdAt }: { createdAt: string }) {
  return <time suppressHydrationWarning>{createdAt}</time>;
}
