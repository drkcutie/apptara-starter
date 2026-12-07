use std::error::Error;
use std::net::{Ipv4Addr, SocketAddr};
use std::process::ExitCode;

use dev_issuer::IssuerSettings;
use settings::SettingsReader;

struct DevIssuerSettings {
    app_env: String,
    port: u16,
    issuer: IssuerSettings,
}

fn read_settings() -> Result<DevIssuerSettings, Box<dyn Error + Send + Sync>> {
    let mut reader = SettingsReader::from_environment();
    let settings = DevIssuerSettings {
        app_env: reader.text("APP_ENV"),
        port: reader.parsed("AUTH_DEV_PORT", "a port number"),
        issuer: IssuerSettings {
            issuer: reader.text("AUTH_ISSUER"),
            audience: reader.text("AUTH_AUDIENCE"),
            signing_secret: reader.text("AUTH_DEV_SIGNING_SECRET"),
        },
    };
    let settings = reader.finish(settings)?;
    if settings.app_env == "production" {
        return Err("The dev token issuer never runs in production. Use the project's hosted auth provider instead.".into());
    }
    Ok(settings)
}

async fn serve(settings: DevIssuerSettings) -> Result<(), Box<dyn Error + Send + Sync>> {
    let router = dev_issuer::router(&settings.issuer)?;
    let listener =
        tokio::net::TcpListener::bind(SocketAddr::from((Ipv4Addr::UNSPECIFIED, settings.port)))
            .await?;
    tracing::info!(address = %listener.local_addr()?, "dev token issuer listening");
    axum::serve(listener, router).await?;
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
        Err(error) => Err(error),
    };
    match outcome {
        Ok(()) => ExitCode::SUCCESS,
        Err(error) => {
            tracing::error!("The dev token issuer cannot start: {error}");
            ExitCode::FAILURE
        }
    }
}
