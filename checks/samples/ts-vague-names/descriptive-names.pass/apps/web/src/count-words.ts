export function countWords(message: MessageEvent<string>): number {
  const { data: text } = message;
  const wordCount = text.split(" ").length;
  return wordCount;
}
