import { listNotes } from "@/features/notes";

export async function formatDate(date: Date): Promise<string> {
  const notes = await listNotes();
  return `${date.toISOString().slice(0, 10)} (${notes.length})`;
}
