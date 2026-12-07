import { listNotes, NoteList } from "@/features/notes";

function newestFirst(notes: string[]): string[] {
  return [...notes].reverse();
}

export default async function NotesPage() {
  const notes = await listNotes();
  return <NoteList notes={newestFirst(notes)} />;
}
