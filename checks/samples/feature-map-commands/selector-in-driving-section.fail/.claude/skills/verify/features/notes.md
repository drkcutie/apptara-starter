# Notes

sync: 0000000

## Sub-features

- Listing notes.

## How to get to it (user POV)

Sign in as a member and open Notes.

## Driving it

- `pnpm verify notes create-note` adds a note.
- The add button is `getByRole("button", { name: "Add note" })`.
- `pnpm verify notes created-note-is-listed` checks the new note shows up.

## Gotchas

- None yet.
