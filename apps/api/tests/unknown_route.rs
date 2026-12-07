mod http;

use axum::http::{Method, StatusCode};
use http::{TestOutcome, send};
use serde_json::json;
use sqlx::PgPool;

#[sqlx::test]
async fn answers_an_unknown_route_with_the_shared_error_body(pool: PgPool) -> TestOutcome {
    let missing = send(pool, Method::GET, "/no-such-route", None).await?;

    assert_eq!(missing.status, StatusCode::NOT_FOUND);
    assert_eq!(
        missing.body,
        json!({ "message": "No route matches GET /no-such-route" })
    );
    Ok(())
}

#[sqlx::test]
async fn answers_an_unsupported_method_with_the_shared_error_body(pool: PgPool) -> TestOutcome {
    let refused = send(pool, Method::PATCH, "/notes", None).await?;

    assert_eq!(refused.status, StatusCode::METHOD_NOT_ALLOWED);
    assert_eq!(
        refused.body,
        json!({ "message": "PATCH is not supported on /notes" })
    );
    Ok(())
}
