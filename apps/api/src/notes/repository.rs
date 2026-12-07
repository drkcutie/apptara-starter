use sqlx::PgPool;
use uuid::Uuid;

use super::models::Note;

pub async fn list_notes(pool: &PgPool) -> Result<Vec<Note>, sqlx::Error> {
    sqlx::query_as!(
        Note,
        "SELECT id, title, body, created_at FROM notes ORDER BY created_at DESC, id DESC"
    )
    .fetch_all(pool)
    .await
}

pub async fn insert_note(pool: &PgPool, title: &str, body: &str) -> Result<Note, sqlx::Error> {
    sqlx::query_as!(
        Note,
        "INSERT INTO notes (title, body) VALUES ($1, $2) RETURNING id, title, body, created_at",
        title,
        body
    )
    .fetch_one(pool)
    .await
}

pub async fn update_note(
    pool: &PgPool,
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
    .fetch_optional(pool)
    .await
}

pub async fn delete_note(pool: &PgPool, id: Uuid) -> Result<bool, sqlx::Error> {
    let deleted = sqlx::query!("DELETE FROM notes WHERE id = $1", id)
        .execute(pool)
        .await?;
    Ok(deleted.rows_affected() > 0)
}
