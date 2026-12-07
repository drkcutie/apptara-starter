use sqlx::PgPool;
use uuid::Uuid;

use super::error::NotesError;
use super::model::{Note, NoteInput};
use super::repo;

pub async fn list_notes(pool: &PgPool) -> Result<Vec<Note>, NotesError> {
    Ok(repo::list_notes(pool).await?)
}

pub async fn create_note(pool: &PgPool, input: NoteInput) -> Result<Note, NotesError> {
    let title = required_title(&input.title)?;
    Ok(repo::insert_note(pool, title, &input.body).await?)
}

pub async fn update_note(pool: &PgPool, id: Uuid, input: NoteInput) -> Result<Note, NotesError> {
    let title = required_title(&input.title)?;
    repo::update_note(pool, id, title, &input.body)
        .await?
        .ok_or(NotesError::NotFound)
}

pub async fn delete_note(pool: &PgPool, id: Uuid) -> Result<(), NotesError> {
    if repo::delete_note(pool, id).await? {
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
