use sqlx::PgPool;
use uuid::Uuid;

use super::errors::NotesError;
use super::models::{Note, NoteInput};
use super::repository;

pub async fn list_notes(pool: &PgPool) -> Result<Vec<Note>, NotesError> {
    Ok(repository::list_notes(pool).await?)
}

pub async fn create_note(pool: &PgPool, input: NoteInput) -> Result<Note, NotesError> {
    let title = required_title(&input.title)?;
    Ok(repository::insert_note(pool, title, &input.body).await?)
}

pub async fn update_note(pool: &PgPool, id: Uuid, input: NoteInput) -> Result<Note, NotesError> {
    let title = required_title(&input.title)?;
    repository::update_note(pool, id, title, &input.body)
        .await?
        .ok_or(NotesError::NotFound)
}

pub async fn delete_note(pool: &PgPool, id: Uuid) -> Result<(), NotesError> {
    if repository::delete_note(pool, id).await? {
        Ok(())
    } else {
        Err(NotesError::NotFound)
    }
}

fn required_title(title: &str) -> Result<&str, NotesError> {
    let trimmed = title.trim();
    if trimmed.is_empty() {
        return Err(NotesError::TitleRequired);
    }
    Ok(trimmed)
}
