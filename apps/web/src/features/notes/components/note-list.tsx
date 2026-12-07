import type { Note } from "@repo/api-client";

export function NoteList({ notes }: { notes: Note[] }) {
  if (notes.length === 0) {
    return <p>No notes yet.</p>;
  }
  return (
    <ul>
      {notes.map((note) => (
        <li key={note.id}>
          <h2>{note.title}</h2>
          <p>{note.body}</p>
        </li>
      ))}
    </ul>
  );
}
