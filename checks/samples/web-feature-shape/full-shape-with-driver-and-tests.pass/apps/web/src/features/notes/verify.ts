import { defineFeatureMap } from "@repo/verify";

export const notesFeatureMap = defineFeatureMap({
  summary: "Members open notes.",
  route: "/notes",
  role: "member",
  actions: {
    openNotes: async () => {},
  },
  invariants: {},
});
