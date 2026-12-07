import { BookingList, listBookings } from "@/features/bookings";
import { listNotes, NoteList } from "@/features/notes";

export default async function DashboardPage() {
  const notes = await listNotes();
  const bookings = await listBookings();
  return (
    <main>
      <NoteList notes={notes} />
      <BookingList bookings={bookings} />
    </main>
  );
}
