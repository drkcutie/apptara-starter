export function NoteList({ notes }: { notes: string[] }) {
  return (
    <ol>
      {notes.map((note) => (
        <li key={note}>{note}</li>
      ))}
    </ol>
  );
}
