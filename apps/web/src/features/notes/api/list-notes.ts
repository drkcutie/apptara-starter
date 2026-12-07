import type { Note } from "@repo/api-client";
import { getApiClient } from "./get-api-client";

export async function listNotes(): Promise<Note[]> {
  const { data: notes, error } = await getApiClient().GET("/notes", { cache: "no-store" });
  if (error) {
    throw new Error(`Listing notes failed: ${error.message}`);
  }
  return notes;
}
