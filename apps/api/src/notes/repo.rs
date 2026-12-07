use database::Database;
use uuid::Uuid;

use super::error::NotesError;
use super::model::Note;

pub async fn list_notes(database: &Database) -> Result<Vec<Note>, sqlx::Error> {
    sqlx::query_as!(
        Note,
        "SELECT id, title, body, created_at FROM notes ORDER BY created_at DESC, id DESC"
    )
    .fetch_all(database.pool())
    .await
}

pub async fn insert_note(
    database: &Database,
    title: &str,
    body: &str,
) -> Result<Note, sqlx::Error> {
    sqlx::query_as!(
        Note,
        "INSERT INTO notes (title, body) VALUES ($1, $2) RETURNING id, title, body, created_at",
        title,
        body
    )
    .fetch_one(database.pool())
    .await
}

pub async fn update_note(
    database: &Database,
    id: Uuid,
    title: &str,
    body: &str,
) -> Result<Option<Note>, sqlx::Error> {
    sqlx::query_as!(
        Note,
        "UPDATE notes SET title = $2, body = $3 WHERE id = $1 RETURNING id, title, body, created_at",
        id,
        title,
        body
    )
    .fetch_optional(database.pool())
    .await
}

pub async fn delete_note(database: &Database, id: Uuid) -> Result<bool, sqlx::Error> {
    let deleted = sqlx::query!("DELETE FROM notes WHERE id = $1", id)
        .execute(database.pool())
        .await?;
    Ok(deleted.rows_affected() > 0)
}

impl From<sqlx::Error> for NotesError {
    fn from(cause: sqlx::Error) -> Self {
        Self::Database(Box::new(cause))
    }
}
