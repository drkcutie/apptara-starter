export function countWords(text: string): number {
  const result = text.split(" ").length;
  return result;
}
