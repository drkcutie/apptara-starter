export function describeVisibility(noteCount: number, canEdit: boolean): string {
  const isVisible = noteCount > 0;
  const hasManyNotes = noteCount > 10;
  const shouldCollapse = hasManyNotes && !canEdit;
  if (shouldCollapse) {
    return "collapsed";
  }
  return isVisible ? "shown" : "hidden";
}
