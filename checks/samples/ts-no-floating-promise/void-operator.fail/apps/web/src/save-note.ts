function saveNote(): Promise<void> {
  return Promise.resolve();
}

export function onSave(): void {
  void saveNote();
}
