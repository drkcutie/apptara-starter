import type { NoteInput } from "@repo/api-client";

function readText(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

export function readNoteId(formData: FormData): string {
  return readText(formData, "id");
}

export function readNoteInput(formData: FormData): NoteInput {
  return { title: readText(formData, "title"), body: readText(formData, "body") };
}
