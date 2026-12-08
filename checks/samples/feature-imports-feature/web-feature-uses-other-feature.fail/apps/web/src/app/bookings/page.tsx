import { BookingList, listBookings } from "@/features/bookings";

export default async function BookingsPage() {
  const bookings = await listBookings();
  return <BookingList bookings={bookings} />;
}
