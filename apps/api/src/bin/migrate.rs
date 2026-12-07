use std::error::Error;

use database::Database;
use settings::SettingsReader;

#[tokio::main]
async fn main() -> Result<(), Box<dyn Error>> {
    let mut reader = SettingsReader::from_environment();
    let database_url = reader.text("DATABASE_URL");
    let database_url = reader.finish(database_url)?;
    let database = Database::connect(&database_url).await?;
    api::migrate(&database).await?;
    Ok(())
}
