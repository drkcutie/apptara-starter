import { listNotes } from "@/features/notes";
import { NoteList } from "@/features/notes/components/note-list";

export default async function NotesPage() {
  const notes = await listNotes();
  return <NoteList notes={notes} />;
}
