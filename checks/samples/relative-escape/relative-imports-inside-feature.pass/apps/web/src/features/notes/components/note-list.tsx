import { NoteTitle } from "./note-title";

export function NoteList({ notes }: { notes: string[] }) {
  return (
    <ul>
      {notes.map((note) => (
        <NoteTitle key={note} title={note} />
      ))}
    </ul>
  );
}
