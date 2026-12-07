export function NoteTitle({ title }: { title: string }) {
  return <h2 key={Date.now()}>{title}</h2>;
}
