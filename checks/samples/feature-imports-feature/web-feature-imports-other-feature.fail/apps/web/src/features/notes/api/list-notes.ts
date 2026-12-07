import { listBookings } from "@/features/bookings";

export async function listNotes(): Promise<string[]> {
  return listBookings();
}
