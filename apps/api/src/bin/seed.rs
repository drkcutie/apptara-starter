use std::error::Error;
use std::path::Path;
use std::process::ExitCode;
use std::time::{SystemTime, UNIX_EPOCH};

use reqwest::Url;
use serde::Deserialize;
use serde_json::json;
use settings::SettingsReader;
use sqlx::PgPool;

type SeedOutcome<T> = Result<T, Box<dyn Error + Send + Sync>>;

const SESSIONS_FOLDER: &str = "playwright/.auth";
const LOCAL_SETTINGS_FILE: &str = ".env.local";

struct SeedSettings {
    database_url: String,
    auth_dev_url: String,
    web_url: String,
    admin_password: String,
    member_password: String,
    readonly_user: String,
    readonly_password: String,
}

struct TestAccount<'a> {
    role: &'static str,
    email: &'static str,
    password: &'a str,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct TokenReply {
    access_token: String,
    expires_in: u64,
}

fn load_local_settings() -> SeedOutcome<()> {
    match dotenvy::from_filename(LOCAL_SETTINGS_FILE) {
        Err(error) if !error.not_found() => Err(error.into()),
        Ok(_) | Err(_) => Ok(()),
    }
}

fn read_settings() -> SeedOutcome<SeedSettings> {
    load_local_settings()?;
    let mut reader = SettingsReader::from_environment();
    if reader.text("APP_ENV") == "production" {
        return Err("Seeding never runs in production: test accounts must not exist there. Seed a local or staging database instead.".into());
    }
    let settings = SeedSettings {
        database_url: reader.text("DATABASE_URL"),
        auth_dev_url: reader.text("AUTH_DEV_URL"),
        web_url: reader.text("WEB_URL"),
        admin_password: reader.text("SEED_ADMIN_PASSWORD"),
        member_password: reader.text("SEED_MEMBER_PASSWORD"),
        readonly_user: reader.text("AGENT_DB_READONLY_USER"),
        readonly_password: reader.text("AGENT_DB_READONLY_PASSWORD"),
    };
    let settings = reader.finish(settings)?;
    Url::parse(&settings.web_url).map_err(|_| {
        format!(
            "WEB_URL must be a URL such as http://localhost:3000, got \"{}\".",
            settings.web_url
        )
    })?;
    Ok(settings)
}

async fn seed_welcome_note(pool: &PgPool) -> SeedOutcome<()> {
    sqlx::query!(
        "INSERT INTO notes (title, body) SELECT $1, $2 WHERE NOT EXISTS (SELECT 1 FROM notes)",
        "Welcome to apptara-starter",
        "This Note was seeded for local development."
    )
    .execute(pool)
    .await?;
    Ok(())
}

async fn seed_readonly_role(pool: &PgPool, user: &str, password: &str) -> SeedOutcome<()> {
    let mut transaction = pool.begin().await?;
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
    transaction.commit().await?;
    Ok(())
}

async fn sign_in(
    client: &reqwest::Client,
    auth_dev_url: &str,
    account: &TestAccount<'_>,
) -> SeedOutcome<TokenReply> {
    client
        .put(format!("{auth_dev_url}/accounts"))
        .json(
            &json!({ "email": account.email, "password": account.password, "role": account.role }),
        )
        .send()
        .await?
        .error_for_status()?;
    Ok(client
        .post(format!("{auth_dev_url}/token"))
        .json(&json!({ "email": account.email, "password": account.password }))
        .send()
        .await?
        .error_for_status()?
        .json()
        .await?)
}

fn save_session(web_url: &str, role: &str, token: &TokenReply) -> SeedOutcome<()> {
    let web_url = Url::parse(web_url)?;
    let now = SystemTime::now().duration_since(UNIX_EPOCH)?.as_secs();
    let session = json!({
        "cookies": [{
            "name": "session",
            "value": token.access_token,
            "domain": web_url.host_str().ok_or("WEB_URL has no host")?,
            "path": "/",
            "expires": now + token.expires_in,
            "httpOnly": true,
            "secure": web_url.scheme() == "https",
            "sameSite": "Lax"
        }],
        "origins": []
    });
    std::fs::create_dir_all(SESSIONS_FOLDER)?;
    let path = Path::new(SESSIONS_FOLDER).join(format!("{role}.json"));
    std::fs::write(&path, format!("{session:#}\n"))?;
    tracing::info!(role, path = %path.display(), "saved signed-in session");
    Ok(())
}

async fn seed(settings: SeedSettings) -> SeedOutcome<()> {
    let pool = PgPool::connect(&settings.database_url).await?;
    seed_welcome_note(&pool).await?;
    seed_readonly_role(&pool, &settings.readonly_user, &settings.readonly_password).await?;
    let client = reqwest::Client::new();
    let accounts = [
        TestAccount {
            role: "admin",
            email: "admin@test.local",
            password: &settings.admin_password,
        },
        TestAccount {
            role: "member",
            email: "member@test.local",
            password: &settings.member_password,
        },
    ];
    for account in &accounts {
        let token = sign_in(&client, &settings.auth_dev_url, account).await?;
        save_session(&settings.web_url, account.role, &token)?;
    }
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
        Ok(settings) => seed(settings).await,
        Err(error) => Err(error),
    };
    match outcome {
        Ok(()) => ExitCode::SUCCESS,
        Err(error) => {
            tracing::error!("Seeding failed: {error}");
            ExitCode::FAILURE
        }
    }
}
