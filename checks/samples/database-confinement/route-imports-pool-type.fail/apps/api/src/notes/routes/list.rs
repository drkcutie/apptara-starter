use sqlx::PgPool;

use crate::notes::service;

pub const PATH: &str = "/notes";

pub async fn list_notes(pool: &PgPool) -> usize {
    pool.size() as usize + service::count()
}
