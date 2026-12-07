import { createApiClient } from "@repo/api-client/src/client";

export async function listNotes(): Promise<string[]> {
  return createApiClient().listNotes();
}
