import { defineFeatureMap } from "@repo/verify";

export const notesFeatureMap = defineFeatureMap({
  summary: "Members keep short notes.",
  route: "/notes",
  role: "member",
  actions: {
    createNote: async () => {},
    deleteNote: async () => {},
  },
  invariants: {
    createdNoteIsListed: async () => {},
  },
});
