use api::app;
use axum::body::Body;
use axum::http::{Request, StatusCode};
use http_body_util::BodyExt;
use serde_json::{Value, json};
use sqlx::PgPool;
use tower::ServiceExt;

type TestOutcome = Result<(), Box<dyn std::error::Error>>;

async fn get_json(
    pool: PgPool,
    path: &str,
) -> Result<(StatusCode, Value), Box<dyn std::error::Error>> {
    let response = app(pool)
        .oneshot(Request::builder().uri(path).body(Body::empty())?)
        .await?;
    let status = response.status();
    let bytes = response.into_body().collect().await?.to_bytes();
    Ok((status, serde_json::from_slice(&bytes)?))
}

#[sqlx::test(fixtures("notes"))]
async fn lists_notes_newest_first(pool: PgPool) -> TestOutcome {
    let (status, notes) = get_json(pool, "/notes").await?;

    assert_eq!(status, StatusCode::OK);
    assert_eq!(
        notes,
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
    let (status, notes) = get_json(pool, "/notes").await?;

    assert_eq!(status, StatusCode::OK);
    assert_eq!(notes, json!([]));
    Ok(())
}
