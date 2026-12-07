use super::repo;
use crate::bookings::service::count_bookings;

pub async fn list_notes(database: &database::Database) -> Vec<String> {
    let mut notes = repo::list_notes(database).await;
    notes.truncate(count_bookings());
    notes
}
