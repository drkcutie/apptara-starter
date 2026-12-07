# Notes

sync: b8cbde1

A signed-in member keeps short notes, each with a title and an optional body, on a single page.

## Sub-features

- **List**: every note shows its title as a heading with its body underneath. With no notes the page says "No notes yet."
- **Add**: the form at the top takes a title (required) and a body, and "Add note" puts the note in the list.
- **Edit**: each note has an "Edit" disclosure holding the same form, filled in; "Save" replaces the title and body.
- **Delete**: each note has a "Delete" button that removes it at once, with no confirmation.

## How to get to it (user POV)

Sign in as any account and you land on Notes. Visiting `/` also sends you there. Someone who is not signed in is sent to the sign-in page instead.

## Driving it

The driver acts as member@test.local and starts on the Notes page.

- `pnpm verify notes create-note` adds a note with a unique title and checks the API lists it.
- `pnpm verify notes edit-note` adds a note, renames it through its Edit form and checks the API has only the new title.
- `pnpm verify notes delete-note` adds a note, deletes it and checks the API no longer lists it.

Invariants:

- `pnpm verify notes created-note-survives-reload`: a new note is still there after reloading the page.
- `pnpm verify notes deleted-note-stays-gone`: a deleted note does not come back after reloading the page.

## Gotchas

- Notes are shared: every signed-in account sees and changes the same list, so driver runs leave their notes behind. Titles are unique per run, so leftovers never confuse a later run.
- The Edit and Add forms both have Title and Body fields. The Edit form stays hidden until its disclosure is opened.
- A session older than its token lifetime is refused by the API and the page bounces to sign in. `pnpm verify doctor` reports this; `pnpm seed` saves fresh sessions.
