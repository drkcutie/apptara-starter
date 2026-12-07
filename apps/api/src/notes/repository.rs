use sqlx::PgPool;

use super::models::Note;

pub async fn list_notes(pool: &PgPool) -> Result<Vec<Note>, sqlx::Error> {
    sqlx::query_as!(
        Note,
        "SELECT id, title, body, created_at FROM notes ORDER BY created_at DESC, id DESC"
    )
    .fetch_all(pool)
    .await
}
