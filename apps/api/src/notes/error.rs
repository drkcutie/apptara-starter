use std::error::Error;
use std::fmt;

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

impl fmt::Display for NotesError {
    fn fmt(&self, formatter: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::NotFound => formatter.write_str("Note not found"),
            Self::TitleRequired => formatter.write_str("A Note needs a title"),
            Self::Database(cause) => write!(formatter, "Notes database error: {cause}"),
        }
    }
}

impl Error for NotesError {}
