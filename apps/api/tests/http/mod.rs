use api::app;
use axum::body::Body;
use axum::http::{Method, Request, StatusCode, header};
use http_body_util::BodyExt;
use serde_json::Value;
use sqlx::PgPool;
use tower::ServiceExt;

pub type TestOutcome = Result<(), Box<dyn std::error::Error>>;

pub struct Reply {
    pub status: StatusCode,
    pub body: Value,
}

pub async fn send(
    pool: PgPool,
    method: Method,
    path: &str,
    json_body: Option<&str>,
) -> Result<Reply, Box<dyn std::error::Error>> {
    let request = Request::builder().method(method).uri(path);
    let request = match json_body {
        Some(json) => request
            .header(header::CONTENT_TYPE, "application/json")
            .body(Body::from(json.to_owned()))?,
        None => request.body(Body::empty())?,
    };
    let response = app(pool).oneshot(request).await?;
    let status = response.status();
    let bytes = response.into_body().collect().await?.to_bytes();
    let body = if bytes.is_empty() {
        Value::Null
    } else {
        serde_json::from_slice(&bytes)?
    };
    Ok(Reply { status, body })
}
