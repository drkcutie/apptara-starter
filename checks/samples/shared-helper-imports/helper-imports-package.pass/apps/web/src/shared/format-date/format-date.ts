import { locale } from "@repo/settings";

export function formatDate(date: Date): string {
  return date.toLocaleDateString(locale);
}
