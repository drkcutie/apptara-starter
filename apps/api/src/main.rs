use std::error::Error;
use std::net::{Ipv4Addr, SocketAddr};

use sqlx::PgPool;

#[tokio::main]
async fn main() -> Result<(), Box<dyn Error>> {
    tracing_subscriber::fmt()
        .with_env_filter(
            tracing_subscriber::EnvFilter::try_from_default_env().unwrap_or_else(|_| "info".into()),
        )
        .init();
    let database_url = std::env::var("DATABASE_URL").map_err(|_| "DATABASE_URL must be set")?;
    let port: u16 = std::env::var("API_PORT")
        .map_err(|_| "API_PORT must be set")?
        .parse()
        .map_err(|_| "API_PORT must be a port number")?;
    let pool = PgPool::connect(&database_url).await?;
    let listener =
        tokio::net::TcpListener::bind(SocketAddr::from((Ipv4Addr::UNSPECIFIED, port))).await?;
    axum::serve(listener, api::app(pool)).await?;
    Ok(())
}
