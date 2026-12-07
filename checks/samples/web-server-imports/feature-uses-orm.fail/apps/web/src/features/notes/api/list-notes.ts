import { drizzle } from "drizzle-orm/node-postgres";

export async function listNotes(): Promise<string[]> {
  return Object.keys(drizzle);
}
