import { Pool } from "pg";

export async function listNotes(): Promise<string[]> {
  const rows = await new Pool().query("SELECT title FROM notes");
  return rows.rows.map((row) => String(row.title));
}
