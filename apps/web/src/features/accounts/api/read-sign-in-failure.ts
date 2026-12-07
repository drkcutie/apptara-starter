export type SignInSearchParams = Promise<Record<string, string | string[] | undefined>>;

export async function readSignInFailure(searchParams: SignInSearchParams): Promise<boolean> {
  const { failed } = await searchParams;
  return failed !== undefined;
}
