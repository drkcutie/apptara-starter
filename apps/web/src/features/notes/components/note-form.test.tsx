import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, type Mock, vi } from "vitest";
import { NoteForm } from "./note-form";

type SubmitAction = (formData: FormData) => Promise<void>;

afterEach(cleanup);

function submittedFields(action: Mock<SubmitAction>): Record<string, FormDataEntryValue> {
  const [formData] = action.mock.lastCall ?? [];
  return formData instanceof FormData ? Object.fromEntries(formData) : {};
}

describe("NoteForm", () => {
  it("submits the typed title and body", async () => {
    const action = vi.fn<SubmitAction>(() => Promise.resolve());
    render(<NoteForm action={action} submitLabel="Add note" />);

    fireEvent.change(screen.getByLabelText("Title"), { target: { value: "Groceries" } });
    fireEvent.change(screen.getByLabelText("Body"), { target: { value: "Milk and eggs" } });
    fireEvent.click(screen.getByRole("button", { name: "Add note" }));

    await waitFor(() => {
      expect(action).toHaveBeenCalledOnce();
    });
    expect(submittedFields(action)).toEqual({ title: "Groceries", body: "Milk and eggs" });
  });

  it("starts from an existing Note and submits its id with the changes", async () => {
    const action = vi.fn<SubmitAction>(() => Promise.resolve());
    render(
      <NoteForm
        action={action}
        submitLabel="Save"
        note={{
          id: "00000000-0000-4000-8000-000000000001",
          title: "First note",
          body: "Written first",
          createdAt: "2026-12-01T09:00:00Z",
        }}
      />,
    );

    expect(screen.getByLabelText("Title")).toHaveProperty("value", "First note");
    fireEvent.change(screen.getByLabelText("Body"), { target: { value: "Rewritten" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => {
      expect(action).toHaveBeenCalledOnce();
    });
    expect(submittedFields(action)).toEqual({
      id: "00000000-0000-4000-8000-000000000001",
      title: "First note",
      body: "Rewritten",
    });
  });

  it("requires a title before submitting", () => {
    render(
      <NoteForm action={vi.fn<SubmitAction>(() => Promise.resolve())} submitLabel="Add note" />,
    );

    expect(screen.getByLabelText("Title")).toHaveProperty("required", true);
  });
});
