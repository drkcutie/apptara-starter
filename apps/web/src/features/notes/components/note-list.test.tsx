import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { NoteList } from "./note-list";

afterEach(cleanup);

describe("NoteList", () => {
  it("shows each Note's title and body in the order given", () => {
    render(
      <NoteList
        notes={[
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
        ]}
      />,
    );

    const headings = screen.getAllByRole("heading").map((heading) => heading.textContent);
    expect(headings).toEqual(["Second note", "First note"]);
    expect(screen.getByText("Written second")).toBeTruthy();
    expect(screen.getByText("Written first")).toBeTruthy();
  });

  it("says there are no Notes when the list is empty", () => {
    render(<NoteList notes={[]} />);

    expect(screen.getByText("No notes yet.")).toBeTruthy();
    expect(screen.queryAllByRole("listitem")).toEqual([]);
  });
});
