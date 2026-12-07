import { createApiClient, type Note } from "@repo/api-client";

export async function listNotes(): Promise<Note[]> {
  const apiUrl = process.env.API_URL;
  if (!apiUrl) {
    throw new Error("API_URL must be set");
  }
  const { data: notes, error } = await createApiClient(apiUrl).GET("/notes", { cache: "no-store" });
  if (error) {
    throw new Error(`Listing notes failed: ${error.message}`);
  }
  return notes;
}
