mod http;

use axum::http::{Method, StatusCode};
use http::{TestOutcome, send};
use serde_json::json;
use sqlx::PgPool;

#[sqlx::test(fixtures("notes"))]
async fn lists_notes_newest_first(pool: PgPool) -> TestOutcome {
    let reply = send(pool, Method::GET, "/notes", None).await?;

    assert_eq!(reply.status, StatusCode::OK);
    assert_eq!(
        reply.body,
        json!([
            {
                "id": "00000000-0000-4000-8000-000000000002",
                "title": "Second note",
                "body": "Written second",
                "createdAt": "2026-12-02T09:00:00Z"
            },
            {
                "id": "00000000-0000-4000-8000-000000000001",
                "title": "First note",
                "body": "Written first",
                "createdAt": "2026-12-01T09:00:00Z"
            }
        ])
    );
    Ok(())
}

#[sqlx::test]
async fn lists_no_notes_when_none_exist(pool: PgPool) -> TestOutcome {
    let reply = send(pool, Method::GET, "/notes", None).await?;

    assert_eq!(reply.status, StatusCode::OK);
    assert_eq!(reply.body, json!([]));
    Ok(())
}
