mod http;

use axum::http::{Method, StatusCode};
use http::{TestOutcome, send};
use serde_json::json;
use sqlx::PgPool;

#[sqlx::test(fixtures("notes"))]
async fn deletes_a_note_so_it_leaves_the_list(pool: PgPool) -> TestOutcome {
    let deleted = send(
        pool.clone(),
        Method::DELETE,
        "/notes/00000000-0000-4000-8000-000000000002",
        None,
    )
    .await?;

    assert_eq!(deleted.status, StatusCode::NO_CONTENT);

    let listed = send(pool, Method::GET, "/notes", None).await?;
    assert_eq!(
        listed.body[0]["id"],
        json!("00000000-0000-4000-8000-000000000001")
    );
    assert_eq!(listed.body.as_array().map(Vec::len), Some(1));
    Ok(())
}

#[sqlx::test]
async fn reports_a_missing_note_as_not_found(pool: PgPool) -> TestOutcome {
    let missing = send(
        pool,
        Method::DELETE,
        "/notes/00000000-0000-4000-8000-000000000009",
        None,
    )
    .await?;

    assert_eq!(missing.status, StatusCode::NOT_FOUND);
    assert_eq!(missing.body, json!({ "message": "Note not found" }));
    Ok(())
}
