use std::collections::HashMap;
use std::sync::Arc;

use app_error::AppError;
use axum::extract::State;
use axum::extract::rejection::JsonRejection;
use axum::http::StatusCode;
use axum::routing::{get, post, put};
use axum::{Json, Router};
use ed25519_dalek::pkcs8::{EncodePrivateKey, KeypairBytes};
use jsonwebtoken::jwk::{Jwk, JwkSet, ThumbprintHash};
use jsonwebtoken::{Algorithm, EncodingKey, Header, encode, get_current_timestamp};
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use tokio::sync::Mutex;

const TOKEN_LIFETIME_SECONDS: u64 = 7 * 24 * 60 * 60;

pub struct IssuerSettings {
    pub issuer: String,
    pub audience: String,
    pub signing_secret: String,
}

struct Account {
    password: String,
    role: String,
}

struct Issuer {
    issuer: String,
    audience: String,
    key_id: String,
    signing_key: EncodingKey,
    key_set: JwkSet,
    accounts: Mutex<HashMap<String, Account>>,
}

#[derive(Deserialize)]
struct AccountInput {
    email: String,
    password: String,
    role: String,
}

#[derive(Deserialize)]
struct Credentials {
    email: String,
    password: String,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct TokenReply {
    access_token: String,
    token_type: &'static str,
    expires_in: u64,
}

#[derive(Serialize)]
struct Claims<'a> {
    iss: &'a str,
    aud: &'a str,
    sub: &'a str,
    email: &'a str,
    role: &'a str,
    iat: u64,
    exp: u64,
}

pub fn router(settings: &IssuerSettings) -> Result<Router, jsonwebtoken::errors::Error> {
    let seed: [u8; 32] = Sha256::digest(settings.signing_secret.as_bytes()).into();
    let der = KeypairBytes {
        secret_key: seed,
        public_key: None,
    }
    .to_pkcs8_der()
    .map_err(|_| jsonwebtoken::errors::ErrorKind::InvalidEddsaKey)?;
    let signing_key = EncodingKey::from_ed_der(der.as_bytes());
    let mut public_key = Jwk::from_encoding_key(&signing_key, Algorithm::EdDSA)?;
    let key_id = public_key.thumbprint(ThumbprintHash::SHA256)?;
    public_key.common.key_id = Some(key_id.clone());
    let issuer = Issuer {
        issuer: settings.issuer.clone(),
        audience: settings.audience.clone(),
        key_id,
        signing_key,
        key_set: JwkSet {
            keys: vec![public_key],
        },
        accounts: Mutex::new(HashMap::new()),
    };
    Ok(Router::new()
        .route("/.well-known/jwks.json", get(key_set))
        .route("/accounts", put(save_account))
        .route("/token", post(issue_token))
        .with_state(Arc::new(issuer)))
}

async fn key_set(State(issuer): State<Arc<Issuer>>) -> Json<JwkSet> {
    Json(issuer.key_set.clone())
}

async fn save_account(
    State(issuer): State<Arc<Issuer>>,
    payload: Result<Json<AccountInput>, JsonRejection>,
) -> Result<StatusCode, AppError> {
    let Json(input) = payload?;
    if input.password.is_empty() {
        return Err(AppError::Invalid(String::from(
            "An account needs a password",
        )));
    }
    issuer.accounts.lock().await.insert(
        input.email,
        Account {
            password: input.password,
            role: input.role,
        },
    );
    Ok(StatusCode::NO_CONTENT)
}

async fn issue_token(
    State(issuer): State<Arc<Issuer>>,
    payload: Result<Json<Credentials>, JsonRejection>,
) -> Result<Json<TokenReply>, AppError> {
    let Json(credentials) = payload?;
    let accounts = issuer.accounts.lock().await;
    let account = accounts
        .get(&credentials.email)
        .filter(|account| account.password == credentials.password)
        .ok_or_else(|| {
            AppError::Unauthorized(String::from("The email or password is not correct"))
        })?;
    let issued_at = get_current_timestamp();
    let claims = Claims {
        iss: &issuer.issuer,
        aud: &issuer.audience,
        sub: &credentials.email,
        email: &credentials.email,
        role: &account.role,
        iat: issued_at,
        exp: issued_at + TOKEN_LIFETIME_SECONDS,
    };
    let mut header = Header::new(Algorithm::EdDSA);
    header.kid = Some(issuer.key_id.clone());
    let access_token = encode(&header, &claims, &issuer.signing_key)
        .map_err(|cause| AppError::Internal(Box::new(cause)))?;
    Ok(Json(TokenReply {
        access_token,
        token_type: "Bearer",
        expires_in: TOKEN_LIFETIME_SECONDS,
    }))
}
