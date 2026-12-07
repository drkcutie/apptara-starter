use app_error::{AppError, ErrorBody};
use axum::Json;
use axum::extract::rejection::{JsonRejection, PathRejection};
use axum::extract::{Path, State};
use database::Database;
use uuid::Uuid;

use crate::notes::model::{Note, NoteInput};
use crate::notes::service;

#[utoipa::path(
    put,
    path = "/notes/{id}",
    operation_id = "updateNote",
    tag = "notes",
    description = "Replaces a Note's title and body.",
    params(("id" = Uuid, Path, description = "The Note's id")),
    request_body = NoteInput,
    responses(
        (status = OK, description = "The updated Note", body = Note),
        (status = BAD_REQUEST, description = "The id or request body is malformed", body = ErrorBody),
        (status = NOT_FOUND, description = "No Note has this id", body = ErrorBody),
        (status = UNPROCESSABLE_ENTITY, description = "The Note has no title", body = ErrorBody),
        (status = UNAUTHORIZED, description = "The request has no valid bearer token", body = ErrorBody),
        (status = INTERNAL_SERVER_ERROR, description = "The Note could not be saved", body = ErrorBody)
    )
)]
pub async fn update_note(
    State(database): State<Database>,
    id: Result<Path<Uuid>, PathRejection>,
    payload: Result<Json<NoteInput>, JsonRejection>,
) -> Result<Json<Note>, AppError> {
    let Path(id) = id?;
    let Json(input) = payload?;
    Ok(Json(service::update_note(&database, id, input).await?))
}
