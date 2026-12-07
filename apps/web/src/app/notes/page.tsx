import {
  createNote,
  deleteNote,
  listNotes,
  NoteForm,
  NoteList,
  updateNote,
} from "@/features/notes";

export const dynamic = "force-dynamic";

export default async function NotesPage() {
  const notes = await listNotes();
  return (
    <main>
      <h1>Notes</h1>
      <NoteForm action={createNote} submitLabel="Add note" />
      <NoteList notes={notes} onUpdate={updateNote} onDelete={deleteNote} />
    </main>
  );
}
