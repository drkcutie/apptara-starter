"use server";

import { refresh } from "next/cache";
import { getApiClient } from "./get-api-client";
import { readNoteId, readNoteInput } from "../components/note-form-data";

export async function updateNote(formData: FormData): Promise<void> {
  const apiClient = await getApiClient();
  const { error } = await apiClient.PUT("/notes/{id}", {
    params: { path: { id: readNoteId(formData) } },
    body: readNoteInput(formData),
  });
  if (error) {
    throw new Error(`Updating the note failed: ${error.message}`);
  }
  refresh();
}
