function saveNote(): Promise<void> {
  return Promise.resolve();
}

export async function onSave(): Promise<void> {
  await saveNote();
}
