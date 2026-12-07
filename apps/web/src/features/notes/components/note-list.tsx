import type { Note } from "@repo/api-client";
import { NoteForm, type NoteFormAction } from "./note-form";

export function NoteList({
  notes,
  onUpdate,
  onDelete,
}: {
  notes: Note[];
  onUpdate: NoteFormAction;
  onDelete: NoteFormAction;
}) {
  if (notes.length === 0) {
    return <p>No notes yet.</p>;
  }
  return (
    <ul>
      {notes.map((note) => (
        <li key={note.id}>
          <h2>{note.title}</h2>
          <p>{note.body}</p>
          <details>
            <summary>Edit</summary>
            <NoteForm action={onUpdate} submitLabel="Save" note={note} />
          </details>
          <form action={onDelete}>
            <input type="hidden" name="id" value={note.id} />
            <button type="submit">Delete</button>
          </form>
        </li>
      ))}
    </ul>
  );
}
