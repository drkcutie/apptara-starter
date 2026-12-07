"use server";

import { refresh } from "next/cache";
import { getApiClient } from "./get-api-client";
import { readNoteInput } from "../components/note-form-data";

export async function createNote(formData: FormData): Promise<void> {
  const apiClient = await getApiClient();
  const { error } = await apiClient.POST("/notes", { body: readNoteInput(formData) });
  if (error) {
    throw new Error(`Creating the note failed: ${error.message}`);
  }
  refresh();
}
