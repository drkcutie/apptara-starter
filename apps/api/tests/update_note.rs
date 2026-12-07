mod http;

use axum::http::{Method, StatusCode};
use http::{TestOutcome, send};
use serde_json::json;
use sqlx::PgPool;

#[sqlx::test(fixtures("notes"))]
async fn updates_a_note_and_keeps_when_it_was_created(pool: PgPool) -> TestOutcome {
    let updated = send(
        pool.clone(),
        Method::PUT,
        "/notes/00000000-0000-4000-8000-000000000001",
        Some(r#"{"title":"First note, edited","body":"Rewritten"}"#),
    )
    .await?;

    let expected = json!({
        "id": "00000000-0000-4000-8000-000000000001",
        "title": "First note, edited",
        "body": "Rewritten",
        "createdAt": "2026-12-01T09:00:00Z"
    });
    assert_eq!(updated.status, StatusCode::OK);
    assert_eq!(updated.body, expected);

    let listed = send(pool, Method::GET, "/notes", None).await?;
    assert_eq!(listed.body[1], expected);
    Ok(())
}

#[sqlx::test]
async fn reports_a_missing_note_as_not_found(pool: PgPool) -> TestOutcome {
    let missing = send(
        pool,
        Method::PUT,
        "/notes/00000000-0000-4000-8000-000000000009",
        Some(r#"{"title":"Nothing here","body":""}"#),
    )
    .await?;

    assert_eq!(missing.status, StatusCode::NOT_FOUND);
    assert_eq!(missing.body, json!({ "message": "Note not found" }));
    Ok(())
}

#[sqlx::test(fixtures("notes"))]
async fn refuses_to_remove_a_note_title(pool: PgPool) -> TestOutcome {
    let refused = send(
        pool,
        Method::PUT,
        "/notes/00000000-0000-4000-8000-000000000001",
        Some(r#"{"title":"","body":"Rewritten"}"#),
    )
    .await?;

    assert_eq!(refused.status, StatusCode::UNPROCESSABLE_ENTITY);
    assert_eq!(refused.body, json!({ "message": "A Note needs a title" }));
    Ok(())
}

#[sqlx::test]
async fn refuses_an_id_that_is_not_a_uuid(pool: PgPool) -> TestOutcome {
    let refused = send(
        pool,
        Method::PUT,
        "/notes/not-a-uuid",
        Some(r#"{"title":"Title","body":""}"#),
    )
    .await?;

    assert_eq!(refused.status, StatusCode::BAD_REQUEST);
    assert!(refused.body["message"].is_string());
    Ok(())
}
