import { locale } from "@repo/settings";
import { listNotes } from "@/features/notes";

export function formatDate(date: Date): string {
  void listNotes;
  return date.toLocaleDateString(locale);
}
