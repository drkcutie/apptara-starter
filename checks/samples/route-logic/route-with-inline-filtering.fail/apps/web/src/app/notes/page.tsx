import { listNotes, NoteList } from "@/features/notes";

export default async function NotesPage() {
  const notes = await listNotes();
  return <NoteList notes={notes.filter((note) => note.length > 0)} />;
}
