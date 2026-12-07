use crate::notes::service;

pub const PATH: &str = "/notes";

pub async fn list_notes(database: &database::Database) -> Vec<String> {
    service::list_notes(database).await
}
