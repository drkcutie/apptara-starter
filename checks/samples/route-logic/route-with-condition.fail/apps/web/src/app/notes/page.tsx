import { listNotes, NoteList } from "@/features/notes";

export default async function NotesPage() {
  const notes = await listNotes();
  if (notes.length === 0) {
    return <p>No notes</p>;
  }
  return <NoteList notes={notes} />;
}
