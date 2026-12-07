use std::error::Error;

use sqlx::PgPool;

#[tokio::main]
async fn main() -> Result<(), Box<dyn Error>> {
    let database_url = std::env::var("DATABASE_URL").map_err(|_| "DATABASE_URL must be set")?;
    let pool = PgPool::connect(&database_url).await?;
    sqlx::query!(
        "INSERT INTO notes (title, body) SELECT $1, $2 WHERE NOT EXISTS (SELECT 1 FROM notes)",
        "Welcome to apptara-starter",
        "This Note was seeded for local development."
    )
    .execute(&pool)
    .await?;
    Ok(())
}
