import { formatDate } from "@/shared/format-date/format-date";

export function BookingDate({ date }: { date: Date }) {
  return <time>{formatDate(date)}</time>;
}
