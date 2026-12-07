import { formatDate } from "../../../shared/format-date/format-date";

export function NoteDate({ date }: { date: Date }) {
  return <time>{formatDate(date)}</time>;
}
