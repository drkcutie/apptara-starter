import { type DriverContext, defineFeatureMap } from "@repo/verify";

const notesApiPath = "/notes";

function addNoteForm({ page }: DriverContext) {
  return page.locator("form").filter({ has: page.getByRole("button", { name: "Add note" }) });
}

function noteItem({ page }: DriverContext, title: string) {
  return page
    .getByRole("listitem")
    .filter({ has: page.getByRole("heading", { name: title, exact: true }) });
}

async function addNote(context: DriverContext): Promise<string> {
  const title = context.uniqueText("Verify note");
  const form = addNoteForm(context);
  await form.getByRole("textbox", { name: "Title" }).fill(title);
  await form.getByRole("textbox", { name: "Body" }).fill(context.uniqueText("Body"));
  await form.getByRole("button", { name: "Add note" }).click();
  await noteItem(context, title).waitFor();
  return title;
}

async function removeNote(context: DriverContext, title: string): Promise<void> {
  await noteItem(context, title).getByRole("button", { name: "Delete" }).click();
  await noteItem(context, title).waitFor({ state: "detached" });
}

export const notesFeatureMap = defineFeatureMap({
  summary: "Signed-in members write, edit and delete short notes on one page.",
  route: "/notes",
  role: "member",
  actions: {
    createNote: async (context) => {
      const title = await addNote(context);
      await context.expectApiToContain(notesApiPath, title);
    },
    editNote: async (context) => {
      const title = await addNote(context);
      const editedTitle = context.uniqueText("Edited note");
      const editedItem = noteItem(context, title);
      await editedItem.getByText("Edit").click();
      await editedItem.getByRole("textbox", { name: "Title" }).fill(editedTitle);
      await editedItem.getByRole("button", { name: "Save" }).click();
      await noteItem(context, editedTitle).waitFor();
      await context.expectApiToContain(notesApiPath, editedTitle);
      await context.expectApiNotToContain(notesApiPath, title);
    },
    deleteNote: async (context) => {
      const title = await addNote(context);
      await removeNote(context, title);
      await context.expectApiNotToContain(notesApiPath, title);
    },
  },
  invariants: {
    createdNoteSurvivesReload: async (context) => {
      const title = await addNote(context);
      await context.page.reload();
      await noteItem(context, title).waitFor();
      await context.expectApiToContain(notesApiPath, title);
    },
    deletedNoteStaysGone: async (context) => {
      const title = await addNote(context);
      await removeNote(context, title);
      await context.page.reload();
      await context.page.getByRole("heading", { name: "Notes", level: 1 }).waitFor();
      if ((await noteItem(context, title).count()) > 0) {
        throw new Error(`The deleted note "${title}" came back after a reload.`);
      }
      await context.expectApiNotToContain(notesApiPath, title);
    },
  },
});
