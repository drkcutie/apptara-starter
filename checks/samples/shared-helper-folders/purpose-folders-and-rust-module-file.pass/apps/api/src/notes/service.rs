use super::repo;
use crate::shared::pagination;

pub async fn list_notes(database: &database::Database) -> Vec<String> {
    let mut notes = repo::list_notes(database).await;
    notes.truncate(pagination::page_size());
    notes
}
