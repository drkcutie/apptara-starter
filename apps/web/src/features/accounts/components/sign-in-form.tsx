export type SignInAction = (formData: FormData) => Promise<void>;

export function SignInForm({ action, hasFailed }: { action: SignInAction; hasFailed: boolean }) {
  return (
    <form action={action}>
      {hasFailed ? <p role="alert">The email or password is not correct.</p> : null}
      <label>
        Email
        <input name="email" type="email" autoComplete="username" required />
      </label>
      <label>
        Password
        <input name="password" type="password" autoComplete="current-password" required />
      </label>
      <button type="submit">Sign in</button>
    </form>
  );
}
