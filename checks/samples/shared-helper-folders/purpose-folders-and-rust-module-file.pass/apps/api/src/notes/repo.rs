use sqlx::Row;

use crate::shared::pagination::page_size;

pub async fn list_notes(database: &database::Database) -> Vec<String> {
    sqlx::query("SELECT title FROM notes LIMIT $1")
        .bind(i64::try_from(page_size()).unwrap_or_default())
        .fetch_all(database.pool())
        .await
        .map(|rows| rows.iter().map(|row| row.get("title")).collect())
        .unwrap_or_default()
}
