export function describeVisibility(noteCount: number): string {
  const visible = noteCount > 0;
  return visible ? "shown" : "hidden";
}
