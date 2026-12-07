import { BookingList, listBookings } from "@/features/bookings";
import { listNotes, NoteList } from "@/features/notes";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const notes = await listNotes();
  const bookings = await listBookings();
  return (
    <main>
      <h1>Dashboard</h1>
      <NoteList notes={notes} />
      <BookingList bookings={bookings} />
    </main>
  );
}
