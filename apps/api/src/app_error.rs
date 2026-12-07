use axum::Json;
use axum::http::StatusCode;
use axum::response::{IntoResponse, Response};
use serde::Serialize;
use utoipa::ToSchema;

#[derive(Debug)]
pub enum AppError {
    Database(sqlx::Error),
}

#[derive(Serialize, ToSchema)]
pub struct ErrorBody {
    message: String,
}

impl From<sqlx::Error> for AppError {
    fn from(cause: sqlx::Error) -> Self {
        Self::Database(cause)
    }
}

impl IntoResponse for AppError {
    fn into_response(self) -> Response {
        match self {
            Self::Database(cause) => {
                tracing::error!(error = %cause, "database request failed");
                (
                    StatusCode::INTERNAL_SERVER_ERROR,
                    Json(ErrorBody {
                        message: String::from("internal error"),
                    }),
                )
                    .into_response()
            }
        }
    }
}
