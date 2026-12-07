import { createApiClient } from "@repo/api-client";
import { redirect } from "next/navigation";
import { readSessionToken, signInPath } from "@/shared/session/session-cookie";
import { readWebSettings } from "@/shared/settings/read-web-settings";

export async function getApiClient() {
  const accessToken = await readSessionToken();
  if (accessToken === undefined) {
    redirect(signInPath);
  }
  const client = createApiClient(readWebSettings().API_URL, accessToken);
  client.use({
    onResponse({ response }) {
      if (response.status === 401) {
        redirect(signInPath);
      }
    },
  });
  return client;
}
