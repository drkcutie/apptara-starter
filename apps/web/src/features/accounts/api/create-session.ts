"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { saveSessionToken, signInPath } from "@/shared/session/session-cookie";
import { readWebSettings } from "@/shared/settings/read-web-settings";

const tokenReplySchema = z.object({
  accessToken: z.string(),
  expiresIn: z.number(),
});

function readText(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

export async function createSession(formData: FormData): Promise<void> {
  const reply = await fetch(readWebSettings().AUTH_SIGN_IN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: readText(formData, "email"),
      password: readText(formData, "password"),
    }),
    cache: "no-store",
  });
  if (reply.status === 401) {
    redirect(`${signInPath}?failed=1`);
  }
  if (!reply.ok) {
    throw new Error(`Signing in failed: the auth provider answered ${String(reply.status)}`);
  }
  const token = tokenReplySchema.parse(await reply.json());
  await saveSessionToken(token.accessToken, token.expiresIn);
  redirect("/notes");
}
