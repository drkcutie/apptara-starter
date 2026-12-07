import { SignInForm, signIn } from "@/features/accounts";

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { failed } = await searchParams;
  return (
    <main>
      <h1>Sign in</h1>
      <SignInForm action={signIn} hasFailed={failed !== undefined} />
    </main>
  );
}
