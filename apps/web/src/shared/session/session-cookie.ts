import { sessionCookieName } from "@repo/session-cookie";
import { cookies } from "next/headers";

export const signInPath = "/sign-in";

export async function readSessionToken(): Promise<string | undefined> {
  return (await cookies()).get(sessionCookieName)?.value;
}

export async function saveSessionToken(token: string, lifetimeSeconds: number): Promise<void> {
  (await cookies()).set(sessionCookieName, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: true,
    path: "/",
    maxAge: lifetimeSeconds,
  });
}
