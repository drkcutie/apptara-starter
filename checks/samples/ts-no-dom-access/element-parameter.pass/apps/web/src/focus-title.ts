export function focusTitle(title: HTMLInputElement, document: { title: string }): string {
  title.focus();
  return document.title;
}
