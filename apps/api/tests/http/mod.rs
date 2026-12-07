use api::app;
use auth::{AuthSettings, TokenVerifier};
use axum::body::Body;
use axum::http::{Method, Request, StatusCode, header};
use dev_issuer::IssuerSettings;
use http_body_util::BodyExt;
use serde_json::{Value, json};
use sqlx::PgPool;
use tower::ServiceExt;

pub type TestOutcome = Result<(), Box<dyn std::error::Error + Send + Sync>>;

pub struct Reply {
    pub status: StatusCode,
    pub body: Value,
}

pub struct TestProvider {
    pub base_url: String,
    issuer: String,
    audience: String,
}

impl TestProvider {
    pub async fn start(
        issuer: &str,
        audience: &str,
        signing_secret: &str,
    ) -> Result<Self, Box<dyn std::error::Error + Send + Sync>> {
        let router = dev_issuer::router(&IssuerSettings {
            issuer: issuer.to_owned(),
            audience: audience.to_owned(),
            signing_secret: signing_secret.to_owned(),
        })?;
        let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await?;
        let address = listener.local_addr()?;
        tokio::spawn(async move { axum::serve(listener, router).await });
        Ok(Self {
            base_url: format!("http://{address}"),
            issuer: issuer.to_owned(),
            audience: audience.to_owned(),
        })
    }

    pub async fn sign_in(
        &self,
        email: &str,
    ) -> Result<String, Box<dyn std::error::Error + Send + Sync>> {
        let client = reqwest::Client::new();
        let credentials = json!({ "email": email, "password": "test-password" });
        client
            .put(format!("{}/accounts", self.base_url))
            .json(&json!({ "email": email, "password": "test-password", "role": "member" }))
            .send()
            .await?
            .error_for_status()?;
        let token: Value = client
            .post(format!("{}/token", self.base_url))
            .json(&credentials)
            .send()
            .await?
            .error_for_status()?
            .json()
            .await?;
        token["accessToken"]
            .as_str()
            .map(str::to_owned)
            .ok_or_else(|| "the token reply has no accessToken".into())
    }

    fn verifier(&self) -> Result<TokenVerifier, Box<dyn std::error::Error + Send + Sync>> {
        TokenVerifier::new(AuthSettings {
            jwks_url: format!("{}/.well-known/jwks.json", self.base_url),
            issuer: self.issuer.clone(),
            audience: self.audience.clone(),
        })
    }
}

pub async fn send(
    pool: PgPool,
    method: Method,
    path: &str,
    json_body: Option<&str>,
) -> Result<Reply, Box<dyn std::error::Error + Send + Sync>> {
    let provider = TestProvider::start("apptara-test", "apptara-api", "secret").await?;
    let token = provider.sign_in("member@test.local").await?;
    send_as(&provider, pool, method, path, json_body, Some(&token)).await
}

pub async fn send_as(
    provider: &TestProvider,
    pool: PgPool,
    method: Method,
    path: &str,
    json_body: Option<&str>,
    bearer_token: Option<&str>,
) -> Result<Reply, Box<dyn std::error::Error + Send + Sync>> {
    let request = Request::builder().method(method).uri(path);
    let request = match bearer_token {
        Some(token) => request.header(header::AUTHORIZATION, format!("Bearer {token}")),
        None => request,
    };
    let request = match json_body {
        Some(json) => request
            .header(header::CONTENT_TYPE, "application/json")
            .body(Body::from(json.to_owned()))?,
        None => request.body(Body::empty())?,
    };
    let response = app(pool, provider.verifier()?).oneshot(request).await?;
    let status = response.status();
    let bytes = response.into_body().collect().await?.to_bytes();
    let body = if bytes.is_empty() {
        Value::Null
    } else {
        serde_json::from_slice(&bytes)?
    };
    Ok(Reply { status, body })
}
