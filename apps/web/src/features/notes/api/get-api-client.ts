import { createApiClient } from "@repo/api-client";

export function getApiClient() {
  const apiUrl = process.env.API_URL;
  if (!apiUrl) {
    throw new Error("API_URL must be set");
  }
  return createApiClient(apiUrl);
}
