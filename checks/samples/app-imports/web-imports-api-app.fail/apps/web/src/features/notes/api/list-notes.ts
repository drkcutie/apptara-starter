import openapi from "api/openapi.json";

export async function listNotes(): Promise<string[]> {
  return Object.keys(openapi.paths);
}
