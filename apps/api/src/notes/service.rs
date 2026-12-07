use database::Database;
use uuid::Uuid;

use super::error::NotesError;
use super::model::{Note, NoteInput};
use super::repo;

pub async fn list_notes(database: &Database) -> Result<Vec<Note>, NotesError> {
    Ok(repo::list_notes(database).await?)
}

pub async fn create_note(database: &Database, input: NoteInput) -> Result<Note, NotesError> {
    let title = required_title(&input.title)?;
    Ok(repo::insert_note(database, title, &input.body).await?)
}

pub async fn update_note(
    database: &Database,
    id: Uuid,
    input: NoteInput,
) -> Result<Note, NotesError> {
    let title = required_title(&input.title)?;
    repo::update_note(database, id, title, &input.body)
        .await?
        .ok_or(NotesError::NotFound)
}

pub async fn delete_note(database: &Database, id: Uuid) -> Result<(), NotesError> {
    if repo::delete_note(database, id).await? {
        Ok(())
    } else {
        Err(NotesError::NotFound)
    }
}

pub async fn seed_welcome_note(database: &Database) -> Result<(), NotesError> {
    if repo::list_notes(database).await?.is_empty() {
        create_note(
            database,
            NoteInput {
                title: String::from("Welcome to apptara-starter"),
                body: String::from("This Note was seeded for local development."),
            },
        )
        .await?;
    }
    Ok(())
}

fn required_title(title: &str) -> Result<&str, NotesError> {
    let trimmed = title.trim();
    if trimmed.is_empty() {
        return Err(NotesError::TitleRequired);
    }
    Ok(trimmed)
}
