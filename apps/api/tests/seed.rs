mod http;

use std::path::{Path, PathBuf};

use axum::http::{Method, StatusCode};
use http::{TestOutcome, TestProvider, send, send_as};
use serde_json::{Value, json};
use sqlx::{Connection, PgConnection, PgPool};
use tokio::process::Command;
use uuid::Uuid;

struct SeedRun {
    database_url: String,
    readonly_user: String,
    working_folder: PathBuf,
}

impl SeedRun {
    fn new(pool: &PgPool) -> Result<Self, Box<dyn std::error::Error + Send + Sync>> {
        let server_url = std::env::var("DATABASE_URL")?;
        let (server, _) = server_url
            .rsplit_once('/')
            .ok_or("DATABASE_URL has no database name")?;
        let database = pool
            .connect_options()
            .get_database()
            .ok_or("the test pool has no database name")?
            .to_owned();
        let suffix = Uuid::new_v4().simple().to_string();
        let working_folder = std::env::temp_dir().join(format!("seed-test-{suffix}"));
        std::fs::create_dir_all(&working_folder)?;
        Ok(Self {
            database_url: format!("{server}/{database}"),
            readonly_user: format!("agent_readonly_{suffix}"),
            working_folder,
        })
    }

    fn command(&self, app_env: &str, provider: &TestProvider) -> Command {
        let mut command = Command::new(env!("CARGO_BIN_EXE_seed"));
        command
            .current_dir(&self.working_folder)
            .env_clear()
            .env("APP_ENV", app_env)
            .env("DATABASE_URL", &self.database_url)
            .env("AUTH_DEV_URL", &provider.base_url)
            .env("WEB_URL", "http://localhost:3000")
            .env("SEED_ADMIN_PASSWORD", "admin-password")
            .env("SEED_MEMBER_PASSWORD", "member-password")
            .env("AGENT_DB_READONLY_USER", &self.readonly_user)
            .env("AGENT_DB_READONLY_PASSWORD", "readonly-password");
        command
    }

    fn readonly_url(&self) -> Result<String, Box<dyn std::error::Error + Send + Sync>> {
        let (_, host_and_database) = self
            .database_url
            .split_once('@')
            .ok_or("DATABASE_URL has no host")?;
        Ok(format!(
            "postgres://{}:readonly-password@{host_and_database}",
            self.readonly_user
        ))
    }

    fn saved_session(&self, role: &str) -> Result<Value, Box<dyn std::error::Error + Send + Sync>> {
        let path = self
            .working_folder
            .join(Path::new("playwright/.auth").join(format!("{role}.json")));
        Ok(serde_json::from_str(&std::fs::read_to_string(path)?)?)
    }

    async fn remove(self, pool: &PgPool) -> TestOutcome {
        let mut transaction = pool.begin().await?;
        sqlx::query("SELECT set_config('seed.readonly_user', $1, true)")
            .bind(&self.readonly_user)
            .execute(&mut *transaction)
            .await?;
        sqlx::query(
            "DO $$ BEGIN \
             EXECUTE format('DROP OWNED BY %I CASCADE', current_setting('seed.readonly_user')); \
             EXECUTE format('DROP ROLE %I', current_setting('seed.readonly_user')); \
             END $$",
        )
        .execute(&mut *transaction)
        .await?;
        transaction.commit().await?;
        std::fs::remove_dir_all(&self.working_folder)?;
        Ok(())
    }
}

#[sqlx::test]
async fn refuses_to_seed_production(pool: PgPool) -> TestOutcome {
    let provider = TestProvider::start("apptara-test", "apptara-api", "secret").await?;
    let run = SeedRun::new(&pool)?;

    let output = run.command("production", &provider).output().await?;

    let stderr = String::from_utf8(output.stderr)?;
    assert!(!output.status.success());
    assert!(
        stderr.contains(
            "Seeding never runs in production: test accounts must not exist there. Seed a local or staging database instead."
        ),
        "{stderr}"
    );
    assert!(run.saved_session("admin").is_err());
    std::fs::remove_dir_all(&run.working_folder)?;
    Ok(())
}

#[sqlx::test]
async fn refuses_to_seed_without_its_settings(pool: PgPool) -> TestOutcome {
    let provider = TestProvider::start("apptara-test", "apptara-api", "secret").await?;
    let run = SeedRun::new(&pool)?;

    let output = run
        .command("local", &provider)
        .env_remove("SEED_ADMIN_PASSWORD")
        .output()
        .await?;

    let stderr = String::from_utf8(output.stderr)?;
    assert!(!output.status.success());
    assert!(
        stderr.contains("Missing required settings: SEED_ADMIN_PASSWORD."),
        "{stderr}"
    );
    std::fs::remove_dir_all(&run.working_folder)?;
    Ok(())
}

#[sqlx::test]
async fn saves_a_signed_in_session_per_role(pool: PgPool) -> TestOutcome {
    let provider = TestProvider::start("apptara-test", "apptara-api", "secret").await?;
    let run = SeedRun::new(&pool)?;

    let output = run.command("local", &provider).output().await?;
    assert!(
        output.status.success(),
        "{}",
        String::from_utf8(output.stderr)?
    );

    for role in ["admin", "member"] {
        let session = run.saved_session(role)?;
        let cookie = &session["cookies"][0];
        assert_eq!(cookie["name"], json!("session"));
        assert_eq!(cookie["domain"], json!("localhost"));
        assert_eq!(cookie["path"], json!("/"));
        assert_eq!(cookie["httpOnly"], json!(true));
        assert_eq!(session["origins"], json!([]));
        let token = cookie["value"].as_str().ok_or("the cookie has no value")?;
        let reply = send_as(
            &provider,
            pool.clone(),
            Method::GET,
            "/notes",
            None,
            Some(token),
        )
        .await?;
        assert_eq!(reply.status, StatusCode::OK, "{role} session is accepted");
        assert_eq!(reply.body[0]["title"], json!("Welcome to apptara-starter"));
    }
    run.remove(&pool).await
}

#[sqlx::test]
async fn seeds_the_welcome_note_once_however_often_it_runs(pool: PgPool) -> TestOutcome {
    let provider = TestProvider::start("apptara-test", "apptara-api", "secret").await?;
    let run = SeedRun::new(&pool)?;

    for _ in 0..2 {
        let output = run.command("local", &provider).output().await?;
        assert!(
            output.status.success(),
            "{}",
            String::from_utf8(output.stderr)?
        );
    }

    let reply = send(pool.clone(), Method::GET, "/notes", None).await?;
    assert_eq!(reply.status, StatusCode::OK);
    let titles: Vec<&Value> = reply
        .body
        .as_array()
        .ok_or("the reply is not a list")?
        .iter()
        .map(|note| &note["title"])
        .collect();
    assert_eq!(titles, [&json!("Welcome to apptara-starter")]);
    assert_eq!(
        reply.body[0]["body"],
        json!("This Note was seeded for local development.")
    );
    run.remove(&pool).await
}

#[sqlx::test]
async fn creates_accounts_that_sign_in_with_the_local_passwords(pool: PgPool) -> TestOutcome {
    let provider = TestProvider::start("apptara-test", "apptara-api", "secret").await?;
    let run = SeedRun::new(&pool)?;

    let output = run.command("local", &provider).output().await?;
    assert!(
        output.status.success(),
        "{}",
        String::from_utf8(output.stderr)?
    );

    let client = reqwest::Client::new();
    for (email, password) in [
        ("admin@test.local", "admin-password"),
        ("member@test.local", "member-password"),
    ] {
        let reply = client
            .post(format!("{}/token", provider.base_url))
            .json(&json!({ "email": email, "password": password }))
            .send()
            .await?;
        assert_eq!(reply.status(), reqwest::StatusCode::OK, "{email} signs in");
    }
    run.remove(&pool).await
}

#[sqlx::test]
async fn creates_a_read_only_role_that_cannot_write_to_any_table(pool: PgPool) -> TestOutcome {
    let provider = TestProvider::start("apptara-test", "apptara-api", "secret").await?;
    let run = SeedRun::new(&pool)?;

    let output = run.command("local", &provider).output().await?;
    assert!(
        output.status.success(),
        "{}",
        String::from_utf8(output.stderr)?
    );

    let created = send(
        pool.clone(),
        Method::POST,
        "/notes",
        Some(r#"{"title":"Visible to agents","body":"Read through the read-only role"}"#),
    )
    .await?;
    assert_eq!(created.status, StatusCode::CREATED);

    let mut readonly = PgConnection::connect(&run.readonly_url()?).await?;
    let titles: Vec<String> = sqlx::query_scalar("SELECT title FROM notes ORDER BY title")
        .fetch_all(&mut readonly)
        .await?;
    assert_eq!(titles, ["Visible to agents", "Welcome to apptara-starter"]);
    let refused_insert = sqlx::query("INSERT INTO notes (title, body) VALUES ('x', 'y')")
        .execute(&mut readonly)
        .await;
    assert!(refused_insert.is_err());
    let refused_table = sqlx::query("CREATE TABLE intruder (id int)")
        .execute(&mut readonly)
        .await;
    assert!(refused_table.is_err());
    readonly.close().await?;

    let writable_tables: Vec<String> = sqlx::query_scalar(
        "SELECT table_name::text FROM information_schema.tables WHERE table_schema = 'public' \
         AND (has_table_privilege($1, format('%I.%I', table_schema, table_name), 'INSERT') \
           OR has_table_privilege($1, format('%I.%I', table_schema, table_name), 'UPDATE') \
           OR has_table_privilege($1, format('%I.%I', table_schema, table_name), 'DELETE') \
           OR has_table_privilege($1, format('%I.%I', table_schema, table_name), 'TRUNCATE'))",
    )
    .bind(&run.readonly_user)
    .fetch_all(&pool)
    .await?;
    assert_eq!(writable_tables, Vec::<String>::new());
    run.remove(&pool).await
}
