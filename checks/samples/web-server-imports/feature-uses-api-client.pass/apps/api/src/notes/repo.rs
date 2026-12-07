use sqlx::Row;

pub async fn list_notes(database: &database::Database) -> Vec<String> {
    sqlx::query("SELECT title FROM notes")
        .fetch_all(database.pool())
        .await
        .map(|rows| rows.iter().map(|row| row.get("title")).collect())
        .unwrap_or_default()
}
