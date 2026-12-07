use app_error::{AppError, ErrorBody};
use axum::Json;
use axum::extract::State;
use axum::extract::rejection::JsonRejection;
use axum::http::StatusCode;
use database::Database;

use crate::notes::model::{Note, NoteInput};
use crate::notes::service;

#[utoipa::path(
    post,
    path = "/notes",
    operation_id = "createNote",
    tag = "notes",
    description = "Creates a Note.",
    request_body = NoteInput,
    responses(
        (status = CREATED, description = "The created Note", body = Note),
        (status = BAD_REQUEST, description = "The request body is not a Note", body = ErrorBody),
        (status = UNPROCESSABLE_ENTITY, description = "The Note has no title", body = ErrorBody),
        (status = UNAUTHORIZED, description = "The request has no valid bearer token", body = ErrorBody),
        (status = INTERNAL_SERVER_ERROR, description = "The Note could not be saved", body = ErrorBody)
    )
)]
pub async fn create_note(
    State(database): State<Database>,
    payload: Result<Json<NoteInput>, JsonRejection>,
) -> Result<(StatusCode, Json<Note>), AppError> {
    let Json(input) = payload?;
    Ok((
        StatusCode::CREATED,
        Json(service::create_note(&database, input).await?),
    ))
}
