use super::repo;

pub async fn list_notes(database: &database::Database) -> Vec<String> {
    repo::list_notes(database).await
}
