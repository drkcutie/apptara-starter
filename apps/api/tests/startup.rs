use std::process::Command;

type TestOutcome = Result<(), Box<dyn std::error::Error>>;

#[test]
fn refuses_to_start_and_names_every_missing_setting() -> TestOutcome {
    let output = Command::new(env!("CARGO_BIN_EXE_api"))
        .env_clear()
        .env("DATABASE_URL", "postgres://localhost/unused")
        .env("API_PORT", "8080")
        .env("AUTH_ISSUER", "")
        .output()?;

    let stderr = String::from_utf8(output.stderr)?;
    assert!(!output.status.success());
    assert!(
        stderr.contains(
            "Missing required settings: AUTH_JWKS_URL, AUTH_ISSUER, AUTH_AUDIENCE. Set them in the environment; .env.example lists every name."
        ),
        "{stderr}"
    );
    Ok(())
}

#[test]
fn refuses_to_start_on_a_port_that_is_not_a_number() -> TestOutcome {
    let output = Command::new(env!("CARGO_BIN_EXE_api"))
        .env_clear()
        .env("DATABASE_URL", "postgres://localhost/unused")
        .env("API_PORT", "eighty")
        .env("AUTH_JWKS_URL", "http://localhost/jwks.json")
        .env("AUTH_ISSUER", "apptara-test")
        .env("AUTH_AUDIENCE", "apptara-api")
        .output()?;

    let stderr = String::from_utf8(output.stderr)?;
    assert!(!output.status.success());
    assert!(
        stderr.contains("API_PORT must be a port number, got \"eighty\"."),
        "{stderr}"
    );
    Ok(())
}
