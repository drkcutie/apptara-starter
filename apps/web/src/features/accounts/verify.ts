import { type DriverContext, defineFeatureMap } from "@repo/verify";

const signedInLandingPath = "/notes";

async function submitSignIn({ page }: DriverContext, email: string, password: string) {
  await page.getByRole("textbox", { name: "Email" }).fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
}

export const accountsFeatureMap = defineFeatureMap({
  summary: "Visitors sign in with an email and password and land on their notes.",
  route: "/sign-in",
  role: "visitor",
  actions: {
    signInAsMember: async (context) => {
      const { email, password } = context.testAccount("member");
      await submitSignIn(context, email, password);
      await context.page.waitForURL((url) => url.pathname === signedInLandingPath);
      await context.page.getByRole("heading", { name: "Notes", level: 1 }).waitFor();
    },
    signInWithWrongPassword: async (context) => {
      const { email } = context.testAccount("member");
      await submitSignIn(context, email, context.uniqueText("wrong password"));
      await context.page
        .getByRole("alert")
        .filter({ hasText: "The email or password is not correct." })
        .waitFor();
    },
  },
  invariants: {
    signedOutVisitorIsSentToSignIn: async ({ page }) => {
      await page.goto(signedInLandingPath);
      await page.waitForURL((url) => url.pathname === "/sign-in");
      await page.getByRole("heading", { name: "Sign in", level: 1 }).waitFor();
    },
  },
});
