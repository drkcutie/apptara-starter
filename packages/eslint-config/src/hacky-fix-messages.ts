export const hackyFixMessages = {
  domAccess:
    "Direct DOM access through `document` is banned. Use React state, props and refs instead, or a reviewed hook from the effects package for browser APIs.",
  pageReload:
    "Page reloads (`location.reload()`) are banned. Use a state update, or `router.refresh()` from `next/navigation` to re-fetch server data, instead.",
  forcedRerender:
    "Forced re-renders (a random or time-based `key`, `forceUpdate()`) are banned. Use a stable `key` such as the item's id, and update state so React re-renders, instead.",
  hydrationSuppression:
    "`suppressHydrationWarning` is banned. Use the same markup on server and client instead, moving browser-only values into a hook from the effects package.",
};
