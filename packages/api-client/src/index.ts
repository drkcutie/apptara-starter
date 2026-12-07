import createClient from "openapi-fetch";
import type { components, paths } from "./schema";

export type Note = components["schemas"]["Note"];
export type NoteInput = components["schemas"]["NoteInput"];

export function createApiClient(baseUrl: string, accessToken: string) {
  return createClient<paths>({ baseUrl, headers: { Authorization: `Bearer ${accessToken}` } });
}
