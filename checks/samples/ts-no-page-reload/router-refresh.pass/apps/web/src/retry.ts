export function retry(router: { refresh: () => void }): void {
  router.refresh();
}
