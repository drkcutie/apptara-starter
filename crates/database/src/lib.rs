use sqlx::PgPool;
use sqlx::migrate::{MigrateError, Migrator};

#[derive(Clone, Debug)]
pub struct Database {
    pool: PgPool,
}

impl Database {
    #[must_use]
    pub fn new(pool: PgPool) -> Self {
        Self { pool }
    }

    pub async fn connect(url: &str) -> Result<Self, sqlx::Error> {
        Ok(Self::new(PgPool::connect(url).await?))
    }

    #[must_use]
    pub fn pool(&self) -> &PgPool {
        &self.pool
    }

    pub async fn migrate(&self, migrator: &Migrator) -> Result<(), MigrateError> {
        migrator.run(&self.pool).await
    }

    pub async fn grant_read_only_role(
        &self,
        user: &str,
        password: &str,
    ) -> Result<(), sqlx::Error> {
        let mut transaction = self.pool.begin().await?;
        sqlx::query!(
            "SELECT set_config('seed.readonly_user', $1, true) AS readonly_user, set_config('seed.readonly_password', $2, true) AS readonly_password",
            user,
            password
        )
        .fetch_one(&mut *transaction)
        .await?;
        sqlx::query!(
            r"DO $$
DECLARE
  readonly_user text := current_setting('seed.readonly_user');
  readonly_password text := current_setting('seed.readonly_password');
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = readonly_user) THEN
    EXECUTE format('ALTER ROLE %I WITH LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS PASSWORD %L', readonly_user, readonly_password);
  ELSE
    EXECUTE format('CREATE ROLE %I WITH LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS PASSWORD %L', readonly_user, readonly_password);
  END IF;
  EXECUTE format('ALTER ROLE %I SET default_transaction_read_only = on', readonly_user);
  EXECUTE format('GRANT CONNECT ON DATABASE %I TO %I', current_database(), readonly_user);
  EXECUTE format('GRANT USAGE ON SCHEMA public TO %I', readonly_user);
  EXECUTE format('GRANT SELECT ON ALL TABLES IN SCHEMA public TO %I', readonly_user);
  EXECUTE format('GRANT SELECT ON ALL SEQUENCES IN SCHEMA public TO %I', readonly_user);
  EXECUTE format('ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT ON TABLES TO %I', readonly_user);
  EXECUTE format('ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT ON SEQUENCES TO %I', readonly_user);
END
$$"
        )
        .execute(&mut *transaction)
        .await?;
        transaction.commit().await
    }
}
