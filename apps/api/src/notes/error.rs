use app_error::AppError;

#[derive(Debug)]
pub enum NotesError {
    NotFound,
    TitleRequired,
    Database(sqlx::Error),
}

impl From<sqlx::Error> for NotesError {
    fn from(cause: sqlx::Error) -> Self {
        Self::Database(cause)
    }
}

impl From<NotesError> for AppError {
    fn from(error: NotesError) -> Self {
        match error {
            NotesError::NotFound => Self::NotFound(String::from("Note not found")),
            NotesError::TitleRequired => Self::Invalid(String::from("A Note needs a title")),
            NotesError::Database(cause) => Self::Internal(Box::new(cause)),
        }
    }
}
