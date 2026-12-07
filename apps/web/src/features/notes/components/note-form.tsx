import type { Note } from "@repo/api-client";
import { Button } from "@repo/ui";

export type NoteFormAction = (formData: FormData) => Promise<void>;

export function NoteForm({
  action,
  submitLabel,
  note,
}: {
  action: NoteFormAction;
  submitLabel: string;
  note?: Note;
}) {
  return (
    <form action={action}>
      {note ? <input type="hidden" name="id" value={note.id} /> : null}
      <label>
        Title
        <input name="title" required defaultValue={note?.title} />
      </label>
      <label>
        Body
        <textarea name="body" defaultValue={note?.body} />
      </label>
      <Button type="submit">{submitLabel}</Button>
    </form>
  );
}
