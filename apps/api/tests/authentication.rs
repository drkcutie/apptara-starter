mod http;

use axum::http::{Method, StatusCode};
use http::{TestOutcome, TestProvider, send, send_as};
use serde_json::json;
use sqlx::PgPool;

#[sqlx::test]
async fn accepts_a_token_from_the_configured_provider(pool: PgPool) -> TestOutcome {
    let reply = send(pool, Method::GET, "/notes", None).await?;

    assert_eq!(reply.status, StatusCode::OK);
    Ok(())
}

#[sqlx::test]
async fn rejects_a_request_without_a_token(pool: PgPool) -> TestOutcome {
    let provider = TestProvider::start("apptara-test", "apptara-api", "secret").await?;

    let reply = send_as(&provider, pool, Method::GET, "/notes", None, None).await?;

    assert_eq!(reply.status, StatusCode::UNAUTHORIZED);
    assert_eq!(
        reply.body,
        json!({ "message": "Sign in to continue: the request has no bearer token" })
    );
    Ok(())
}

#[sqlx::test]
async fn rejects_a_token_that_is_not_a_signed_token(pool: PgPool) -> TestOutcome {
    let provider = TestProvider::start("apptara-test", "apptara-api", "secret").await?;

    let reply = send_as(
        &provider,
        pool,
        Method::GET,
        "/notes",
        None,
        Some("not-a-token"),
    )
    .await?;

    assert_eq!(reply.status, StatusCode::UNAUTHORIZED);
    assert_eq!(
        reply.body,
        json!({ "message": "Sign in again: the bearer token is not valid" })
    );
    Ok(())
}

#[sqlx::test]
async fn rejects_a_token_signed_by_another_provider(pool: PgPool) -> TestOutcome {
    let provider = TestProvider::start("apptara-test", "apptara-api", "secret").await?;
    let impostor = TestProvider::start("apptara-test", "apptara-api", "other-secret").await?;
    let token = impostor.sign_in("member@test.local").await?;

    let reply = send_as(&provider, pool, Method::GET, "/notes", None, Some(&token)).await?;

    assert_eq!(reply.status, StatusCode::UNAUTHORIZED);
    Ok(())
}

#[sqlx::test]
async fn rejects_a_token_from_another_issuer(pool: PgPool) -> TestOutcome {
    let provider = TestProvider::start("apptara-test", "apptara-api", "secret").await?;
    let other_issuer = TestProvider::start("someone-else", "apptara-api", "secret").await?;
    let token = other_issuer.sign_in("member@test.local").await?;

    let reply = send_as(&provider, pool, Method::GET, "/notes", None, Some(&token)).await?;

    assert_eq!(reply.status, StatusCode::UNAUTHORIZED);
    Ok(())
}

#[sqlx::test]
async fn rejects_a_token_meant_for_another_audience(pool: PgPool) -> TestOutcome {
    let provider = TestProvider::start("apptara-test", "apptara-api", "secret").await?;
    let other_audience = TestProvider::start("apptara-test", "another-api", "secret").await?;
    let token = other_audience.sign_in("member@test.local").await?;

    let reply = send_as(&provider, pool, Method::GET, "/notes", None, Some(&token)).await?;

    assert_eq!(reply.status, StatusCode::UNAUTHORIZED);
    Ok(())
}
