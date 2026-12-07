import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SignInForm } from "./sign-in-form";

afterEach(cleanup);

describe("SignInForm", () => {
  it("submits the typed email and password", async () => {
    const action = vi.fn<(formData: FormData) => Promise<void>>();
    render(<SignInForm action={action} hasFailed={false} />);

    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "member@test.local" } });
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "secret" } });
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));

    await waitFor(() => {
      expect(action).toHaveBeenCalledOnce();
    });
    const [formData] = action.mock.lastCall ?? [];
    expect(formData instanceof FormData ? Object.fromEntries(formData) : {}).toEqual({
      email: "member@test.local",
      password: "secret",
    });
  });

  it("tells the user when the last sign-in failed", () => {
    render(<SignInForm action={vi.fn<(formData: FormData) => Promise<void>>()} hasFailed />);

    expect(screen.getByRole("alert").textContent).toBe("The email or password is not correct.");
  });

  it("shows no failure before the first attempt", () => {
    render(
      <SignInForm action={vi.fn<(formData: FormData) => Promise<void>>()} hasFailed={false} />,
    );

    expect(screen.queryByRole("alert")).toBeNull();
  });
});
