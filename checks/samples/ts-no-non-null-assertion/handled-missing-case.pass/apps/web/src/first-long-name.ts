export function firstLongName(names: string[]): string {
  return names.find((name) => name.length > 3) ?? "";
}
