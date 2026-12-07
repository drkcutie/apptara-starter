use std::error::Error;

use axum::Json;
use axum::extract::rejection::{JsonRejection, PathRejection};
use axum::http::{Method, StatusCode, Uri};
use axum::response::{IntoResponse, Response};
use serde::Serialize;
use utoipa::ToSchema;

#[derive(Debug)]
pub enum AppError {
    BadRequest(String),
    Unauthorized(String),
    NotFound(String),
    MethodNotAllowed(String),
    Invalid(String),
    Internal(Box<dyn Error + Send + Sync>),
}

#[derive(Serialize, ToSchema)]
pub struct ErrorBody {
    message: String,
}

impl AppError {
    #[must_use]
    pub fn route_not_found(method: &Method, uri: &Uri) -> Self {
        Self::NotFound(format!("No route matches {method} {}", uri.path()))
    }

    #[must_use]
    pub fn method_not_allowed(method: &Method, uri: &Uri) -> Self {
        Self::MethodNotAllowed(format!("{method} is not supported on {}", uri.path()))
    }
}

impl From<JsonRejection> for AppError {
    fn from(rejection: JsonRejection) -> Self {
        Self::BadRequest(rejection.body_text())
    }
}

impl From<PathRejection> for AppError {
    fn from(rejection: PathRejection) -> Self {
        Self::BadRequest(rejection.body_text())
    }
}

impl IntoResponse for AppError {
    fn into_response(self) -> Response {
        let (status, message) = match self {
            Self::BadRequest(message) => (StatusCode::BAD_REQUEST, message),
            Self::Unauthorized(message) => (StatusCode::UNAUTHORIZED, message),
            Self::NotFound(message) => (StatusCode::NOT_FOUND, message),
            Self::MethodNotAllowed(message) => (StatusCode::METHOD_NOT_ALLOWED, message),
            Self::Invalid(message) => (StatusCode::UNPROCESSABLE_ENTITY, message),
            Self::Internal(cause) => {
                tracing::error!(error = %cause, "request failed");
                (
                    StatusCode::INTERNAL_SERVER_ERROR,
                    String::from("internal error"),
                )
            }
        };
        (status, Json(ErrorBody { message })).into_response()
    }
}
