import { createApiClient } from "@repo/api-client";

export async function listNotes(): Promise<string[]> {
  return createApiClient().listNotes();
}
