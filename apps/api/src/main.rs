use std::error::Error;
use std::net::{Ipv4Addr, SocketAddr};
use std::process::ExitCode;

use auth::{AuthSettings, TokenVerifier};
use settings::{SettingsError, SettingsReader};
use sqlx::PgPool;

struct ApiSettings {
    database_url: String,
    port: u16,
    auth: AuthSettings,
}

fn read_settings() -> Result<ApiSettings, SettingsError> {
    let mut reader = SettingsReader::from_environment();
    let settings = ApiSettings {
        database_url: reader.text("DATABASE_URL"),
        port: reader.parsed("API_PORT", "a port number"),
        auth: AuthSettings {
            jwks_url: reader.text("AUTH_JWKS_URL"),
            issuer: reader.text("AUTH_ISSUER"),
            audience: reader.text("AUTH_AUDIENCE"),
        },
    };
    reader.finish(settings)
}

async fn serve(settings: ApiSettings) -> Result<(), Box<dyn Error + Send + Sync>> {
    let verifier = TokenVerifier::new(settings.auth)?;
    let pool = PgPool::connect(&settings.database_url).await?;
    let listener =
        tokio::net::TcpListener::bind(SocketAddr::from((Ipv4Addr::UNSPECIFIED, settings.port)))
            .await?;
    axum::serve(listener, api::app(pool, verifier)).await?;
    Ok(())
}

#[tokio::main]
async fn main() -> ExitCode {
    tracing_subscriber::fmt()
        .with_writer(std::io::stderr)
        .with_env_filter(
            tracing_subscriber::EnvFilter::try_from_default_env().unwrap_or_else(|_| "info".into()),
        )
        .init();
    let outcome = match read_settings() {
        Ok(settings) => serve(settings).await,
        Err(error) => Err(error.into()),
    };
    match outcome {
        Ok(()) => ExitCode::SUCCESS,
        Err(error) => {
            tracing::error!("The API cannot start: {error}");
            ExitCode::FAILURE
        }
    }
}
