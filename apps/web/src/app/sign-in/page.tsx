import {
  createSession,
  readSignInFailure,
  SignInForm,
  type SignInSearchParams,
} from "@/features/accounts";

export default async function SignInPage({ searchParams }: { searchParams: SignInSearchParams }) {
  const hasFailed = await readSignInFailure(searchParams);
  return (
    <main>
      <h1>Sign in</h1>
      <SignInForm action={createSession} hasFailed={hasFailed} />
    </main>
  );
}
