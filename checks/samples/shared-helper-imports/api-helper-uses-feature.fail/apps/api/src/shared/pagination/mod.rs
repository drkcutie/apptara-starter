use crate::notes::model::Note;

pub fn first(notes: Vec<Note>) -> Option<Note> {
    notes.into_iter().next()
}
