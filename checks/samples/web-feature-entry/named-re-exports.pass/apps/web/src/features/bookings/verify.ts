import { defineFeatureMap } from "@repo/verify";

export const bookingsFeatureMap = defineFeatureMap({
  summary: "Members open bookings.",
  route: "/bookings",
  role: "member",
  actions: {
    openBookings: async () => {},
  },
  invariants: {},
});
