"use server";

import { refresh } from "next/cache";
import { getApiClient } from "./get-api-client";
import { readNoteId } from "../components/note-form-data";

export async function deleteNote(formData: FormData): Promise<void> {
  const apiClient = await getApiClient();
  const { error } = await apiClient.DELETE("/notes/{id}", {
    params: { path: { id: readNoteId(formData) } },
  });
  if (error) {
    throw new Error(`Deleting the note failed: ${error.message}`);
  }
  refresh();
}
