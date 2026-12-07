use std::process::Command;

type TestOutcome = Result<(), Box<dyn std::error::Error>>;

fn dev_issuer(app_env: &str) -> Command {
    let mut command = Command::new(env!("CARGO_BIN_EXE_dev-issuer"));
    command
        .env_clear()
        .env("APP_ENV", app_env)
        .env("AUTH_DEV_PORT", "0")
        .env("AUTH_ISSUER", "apptara-test")
        .env("AUTH_AUDIENCE", "apptara-api")
        .env("AUTH_DEV_SIGNING_SECRET", "secret");
    command
}

#[test]
fn refuses_to_run_in_production() -> TestOutcome {
    let output = dev_issuer("production").output()?;

    let stderr = String::from_utf8(output.stderr)?;
    assert!(!output.status.success());
    assert!(
        stderr.contains("The dev token issuer never runs in production. Use the project's hosted auth provider instead."),
        "{stderr}"
    );
    Ok(())
}

#[test]
fn refuses_to_start_without_its_settings() -> TestOutcome {
    let output = dev_issuer("local")
        .env_remove("AUTH_DEV_SIGNING_SECRET")
        .output()?;

    let stderr = String::from_utf8(output.stderr)?;
    assert!(!output.status.success());
    assert!(
        stderr.contains("Missing required settings: AUTH_DEV_SIGNING_SECRET."),
        "{stderr}"
    );
    Ok(())
}
