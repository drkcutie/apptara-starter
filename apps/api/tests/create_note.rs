mod http;

use axum::http::{Method, StatusCode};
use http::{TestOutcome, send};
use serde_json::json;
use sqlx::PgPool;

#[sqlx::test]
async fn creates_a_note_that_then_appears_in_the_list(pool: PgPool) -> TestOutcome {
    let created = send(
        pool.clone(),
        Method::POST,
        "/notes",
        Some(r#"{"title":"Groceries","body":"Milk and eggs"}"#),
    )
    .await?;

    assert_eq!(created.status, StatusCode::CREATED);
    assert_eq!(created.body["title"], json!("Groceries"));
    assert_eq!(created.body["body"], json!("Milk and eggs"));

    let listed = send(pool, Method::GET, "/notes", None).await?;
    assert_eq!(listed.body, json!([created.body]));
    Ok(())
}

#[sqlx::test]
async fn refuses_a_note_without_a_title(pool: PgPool) -> TestOutcome {
    let refused = send(
        pool.clone(),
        Method::POST,
        "/notes",
        Some(r#"{"title":"   ","body":"No title"}"#),
    )
    .await?;

    assert_eq!(refused.status, StatusCode::UNPROCESSABLE_ENTITY);
    assert_eq!(refused.body, json!({ "message": "A Note needs a title" }));

    let listed = send(pool, Method::GET, "/notes", None).await?;
    assert_eq!(listed.body, json!([]));
    Ok(())
}

#[sqlx::test]
async fn refuses_a_request_body_that_is_not_a_note(pool: PgPool) -> TestOutcome {
    let refused = send(
        pool,
        Method::POST,
        "/notes",
        Some(r#"{"title":"Missing body"}"#),
    )
    .await?;

    assert_eq!(refused.status, StatusCode::BAD_REQUEST);
    assert!(refused.body["message"].is_string());
    Ok(())
}
