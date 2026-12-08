import { BookingList } from "@/features/bookings";

export function NoteList({ notes }: { notes: string[] }) {
  return (
    <ul>
      {notes.map((note) => (
        <li key={note}>{note}</li>
      ))}
      <BookingList bookings={[]} />
    </ul>
  );
}
