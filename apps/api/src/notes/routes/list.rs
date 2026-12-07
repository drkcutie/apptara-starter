use app_error::{AppError, ErrorBody};
use axum::Json;
use axum::extract::State;
use database::Database;

use crate::notes::model::Note;
use crate::notes::service;

#[utoipa::path(
    get,
    path = "/notes",
    operation_id = "listNotes",
    tag = "notes",
    description = "Lists every Note, newest first.",
    responses(
        (status = OK, description = "All Notes, newest first", body = Vec<Note>),
        (status = UNAUTHORIZED, description = "The request has no valid bearer token", body = ErrorBody),
        (status = INTERNAL_SERVER_ERROR, description = "The Notes could not be read", body = ErrorBody)
    )
)]
pub async fn list_notes(State(database): State<Database>) -> Result<Json<Vec<Note>>, AppError> {
    Ok(Json(service::list_notes(&database).await?))
}
