use std::error::Error;

use app_error::AppError;

#[derive(Debug)]
pub enum NotesError {
    NotFound,
    TitleRequired,
    Database(Box<dyn Error + Send + Sync>),
}

impl From<NotesError> for AppError {
    fn from(error: NotesError) -> Self {
        match error {
            NotesError::NotFound => Self::NotFound(String::from("Note not found")),
            NotesError::TitleRequired => Self::Invalid(String::from("A Note needs a title")),
            NotesError::Database(cause) => Self::Internal(cause),
        }
    }
}
