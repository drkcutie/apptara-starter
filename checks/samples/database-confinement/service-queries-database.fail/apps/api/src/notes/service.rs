pub async fn list_notes(database: &database::Database) -> Vec<String> {
    sqlx::query_scalar("SELECT title FROM notes")
        .fetch_all(database.pool())
        .await
        .unwrap_or_default()
}
