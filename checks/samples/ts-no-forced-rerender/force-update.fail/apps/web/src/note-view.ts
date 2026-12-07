export function refreshView(view: { forceUpdate: () => void }): void {
  view.forceUpdate();
}
