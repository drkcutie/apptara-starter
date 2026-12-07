use std::error::Error;
use std::sync::Arc;
use std::time::{Duration, Instant};

use app_error::AppError;
use axum::extract::{Request, State};
use axum::http::header;
use axum::middleware::Next;
use axum::response::Response;
use jsonwebtoken::jwk::{Jwk, JwkSet};
use jsonwebtoken::{Algorithm, DecodingKey, Validation, decode, decode_header};
use serde::Deserialize;
use tokio::sync::Mutex;

const KEY_SET_REFRESH_INTERVAL: Duration = Duration::from_secs(30);
const ACCEPTED_ALGORITHMS: [Algorithm; 9] = [
    Algorithm::RS256,
    Algorithm::RS384,
    Algorithm::RS512,
    Algorithm::PS256,
    Algorithm::PS384,
    Algorithm::PS512,
    Algorithm::ES256,
    Algorithm::ES384,
    Algorithm::EdDSA,
];

pub struct AuthSettings {
    pub jwks_url: String,
    pub issuer: String,
    pub audience: String,
}

#[derive(Clone, Debug)]
pub struct Identity {
    pub subject: String,
}

#[derive(Clone)]
pub struct TokenVerifier {
    inner: Arc<VerifierState>,
}

struct VerifierState {
    settings: AuthSettings,
    client: reqwest::Client,
    key_set: Mutex<CachedKeySet>,
}

struct CachedKeySet {
    keys: JwkSet,
    fetched_at: Option<Instant>,
}

#[derive(Deserialize)]
struct Claims {
    sub: String,
}

#[derive(Debug)]
pub enum AuthError {
    MissingToken,
    InvalidToken,
    KeySetUnavailable(reqwest::Error),
}

impl From<AuthError> for AppError {
    fn from(error: AuthError) -> Self {
        match error {
            AuthError::MissingToken => Self::Unauthorized(String::from(
                "Sign in to continue: the request has no bearer token",
            )),
            AuthError::InvalidToken => {
                Self::Unauthorized(String::from("Sign in again: the bearer token is not valid"))
            }
            AuthError::KeySetUnavailable(cause) => Self::Internal(Box::new(cause)),
        }
    }
}

impl TokenVerifier {
    pub fn new(settings: AuthSettings) -> Result<Self, Box<dyn Error + Send + Sync>> {
        let client = reqwest::Client::builder()
            .timeout(Duration::from_secs(10))
            .build()?;
        Ok(Self {
            inner: Arc::new(VerifierState {
                settings,
                client,
                key_set: Mutex::new(CachedKeySet {
                    keys: JwkSet { keys: Vec::new() },
                    fetched_at: None,
                }),
            }),
        })
    }

    pub async fn verify(&self, token: &str) -> Result<Identity, AuthError> {
        let token_header = decode_header(token).map_err(|_| AuthError::InvalidToken)?;
        if !ACCEPTED_ALGORITHMS.contains(&token_header.alg) {
            return Err(AuthError::InvalidToken);
        }
        let key = self
            .signing_key(token_header.kid.as_deref())
            .await?
            .ok_or(AuthError::InvalidToken)?;
        let decoding_key = DecodingKey::from_jwk(&key).map_err(|_| AuthError::InvalidToken)?;
        let mut validation = Validation::new(token_header.alg);
        validation.set_issuer(&[&self.inner.settings.issuer]);
        validation.set_audience(&[&self.inner.settings.audience]);
        validation.set_required_spec_claims(&["exp", "iss", "aud", "sub"]);
        let claims = decode::<Claims>(token, &decoding_key, &validation)
            .map_err(|_| AuthError::InvalidToken)?
            .claims;
        Ok(Identity {
            subject: claims.sub,
        })
    }

    async fn signing_key(&self, key_id: Option<&str>) -> Result<Option<Jwk>, AuthError> {
        let mut cached = self.inner.key_set.lock().await;
        if let Some(key) = find_key(&cached.keys, key_id) {
            return Ok(Some(key));
        }
        let is_stale = cached
            .fetched_at
            .is_none_or(|fetched_at| fetched_at.elapsed() >= KEY_SET_REFRESH_INTERVAL);
        if !is_stale {
            return Ok(None);
        }
        cached.keys = self.fetch_key_set().await?;
        cached.fetched_at = Some(Instant::now());
        Ok(find_key(&cached.keys, key_id))
    }

    async fn fetch_key_set(&self) -> Result<JwkSet, AuthError> {
        self.inner
            .client
            .get(&self.inner.settings.jwks_url)
            .send()
            .await
            .and_then(reqwest::Response::error_for_status)
            .map_err(AuthError::KeySetUnavailable)?
            .json()
            .await
            .map_err(AuthError::KeySetUnavailable)
    }
}

fn find_key(keys: &JwkSet, key_id: Option<&str>) -> Option<Jwk> {
    match key_id {
        Some(key_id) => keys.find(key_id).cloned(),
        None => match keys.keys.as_slice() {
            [only_key] => Some(only_key.clone()),
            _ => None,
        },
    }
}

pub async fn require_identity(
    State(verifier): State<TokenVerifier>,
    mut request: Request,
    next: Next,
) -> Result<Response, AppError> {
    let token = request
        .headers()
        .get(header::AUTHORIZATION)
        .and_then(|value| value.to_str().ok())
        .and_then(|value| value.strip_prefix("Bearer "))
        .map(str::trim)
        .filter(|token| !token.is_empty())
        .ok_or(AuthError::MissingToken)?;
    let identity = verifier.verify(token).await?;
    request.extensions_mut().insert(identity);
    Ok(next.run(request).await)
}
