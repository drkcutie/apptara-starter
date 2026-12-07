use sqlx::PgPool;

#[derive(Clone, Debug)]
pub struct Database {
    pool: PgPool,
}

impl Database {
    #[must_use]
    pub fn new(pool: PgPool) -> Self {
        Self { pool }
    }

    #[must_use]
    pub fn pool(&self) -> &PgPool {
        &self.pool
    }
}
