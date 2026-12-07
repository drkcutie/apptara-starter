export function greeting(): string {
  // @ts-expect-error
  return 1;
}
