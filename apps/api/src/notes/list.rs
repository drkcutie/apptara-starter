use axum::Json;
use axum::extract::State;
use sqlx::PgPool;

use super::models::Note;
use super::repository;
use crate::app_error::{AppError, ErrorBody};

#[utoipa::path(
    get,
    path = "/notes",
    operation_id = "listNotes",
    tag = "notes",
    description = "Lists every Note, newest first.",
    responses(
        (status = OK, description = "All Notes, newest first", body = Vec<Note>),
        (status = INTERNAL_SERVER_ERROR, description = "The Notes could not be read", body = ErrorBody)
    )
)]
pub async fn list_notes(State(pool): State<PgPool>) -> Result<Json<Vec<Note>>, AppError> {
    Ok(Json(repository::list_notes(&pool).await?))
}
