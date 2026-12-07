import { createApiClient } from "@repo/api-client";

export type NoteFilter = { title: string };

export async function listNotes(): Promise<string[]> {
  return createApiClient().listNotes();
}
