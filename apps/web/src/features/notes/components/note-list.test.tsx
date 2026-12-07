import type { Note } from "@repo/api-client";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, type Mock, vi } from "vitest";
import { NoteList } from "./note-list";

type SubmitAction = (formData: FormData) => Promise<void>;

afterEach(cleanup);

const notes: Note[] = [
  {
    id: "00000000-0000-4000-8000-000000000002",
    title: "Second note",
    body: "Written second",
    createdAt: "2026-12-02T09:00:00Z",
  },
  {
    id: "00000000-0000-4000-8000-000000000001",
    title: "First note",
    body: "Written first",
    createdAt: "2026-12-01T09:00:00Z",
  },
];

function noAction() {
  return vi.fn<SubmitAction>(() => Promise.resolve());
}

function submittedFields(action: Mock<SubmitAction>): Record<string, FormDataEntryValue> {
  const [formData] = action.mock.lastCall ?? [];
  return formData instanceof FormData ? Object.fromEntries(formData) : {};
}

function noteItem(title: string): HTMLElement {
  const heading = screen.getByRole("heading", { name: title });
  const listItem = heading.closest("li");
  if (!listItem) {
    throw new Error(`No list item holds the Note titled ${title}`);
  }
  return listItem;
}

describe("NoteList", () => {
  it("shows each Note's title and body in the order given", () => {
    render(<NoteList notes={notes} onUpdate={noAction()} onDelete={noAction()} />);

    const headings = screen.getAllByRole("heading").map((heading) => heading.textContent);
    expect(headings).toEqual(["Second note", "First note"]);
    expect(screen.getByText("Written second", { selector: "p" })).toBeTruthy();
    expect(screen.getByText("Written first", { selector: "p" })).toBeTruthy();
  });

  it("says there are no Notes when the list is empty", () => {
    render(<NoteList notes={[]} onUpdate={noAction()} onDelete={noAction()} />);

    expect(screen.getByText("No notes yet.")).toBeTruthy();
    expect(screen.queryAllByRole("listitem")).toEqual([]);
  });

  it("deletes the Note whose Delete button is pressed", async () => {
    const onDelete = noAction();
    render(<NoteList notes={notes} onUpdate={noAction()} onDelete={onDelete} />);

    fireEvent.click(within(noteItem("First note")).getByRole("button", { name: "Delete" }));

    await waitFor(() => {
      expect(onDelete).toHaveBeenCalledOnce();
    });
    expect(submittedFields(onDelete)).toEqual({ id: "00000000-0000-4000-8000-000000000001" });
  });

  it("saves edits to the Note whose form is submitted", async () => {
    const onUpdate = noAction();
    render(<NoteList notes={notes} onUpdate={onUpdate} onDelete={noAction()} />);

    const secondNote = within(noteItem("Second note"));
    fireEvent.change(secondNote.getByLabelText("Title"), {
      target: { value: "Second note, edited" },
    });
    fireEvent.click(secondNote.getByRole("button", { name: "Save" }));

    await waitFor(() => {
      expect(onUpdate).toHaveBeenCalledOnce();
    });
    expect(submittedFields(onUpdate)).toEqual({
      id: "00000000-0000-4000-8000-000000000002",
      title: "Second note, edited",
      body: "Written second",
    });
  });
});
