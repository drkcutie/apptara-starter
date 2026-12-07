import { listNotes } from "./api/list-notes";

export { NoteList } from "./components/note-list";
export const listAllNotes = () => listNotes();
