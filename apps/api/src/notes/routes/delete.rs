use app_error::{AppError, ErrorBody};
use axum::extract::rejection::PathRejection;
use axum::extract::{Path, State};
use axum::http::StatusCode;
use database::Database;
use uuid::Uuid;

use crate::notes::service;

#[utoipa::path(
    delete,
    path = "/notes/{id}",
    operation_id = "deleteNote",
    tag = "notes",
    description = "Deletes a Note.",
    params(("id" = Uuid, Path, description = "The Note's id")),
    responses(
        (status = NO_CONTENT, description = "The Note was deleted"),
        (status = BAD_REQUEST, description = "The id is malformed", body = ErrorBody),
        (status = NOT_FOUND, description = "No Note has this id", body = ErrorBody),
        (status = UNAUTHORIZED, description = "The request has no valid bearer token", body = ErrorBody),
        (status = INTERNAL_SERVER_ERROR, description = "The Note could not be deleted", body = ErrorBody)
    )
)]
pub async fn delete_note(
    State(database): State<Database>,
    id: Result<Path<Uuid>, PathRejection>,
) -> Result<StatusCode, AppError> {
    let Path(id) = id?;
    service::delete_note(&database, id).await?;
    Ok(StatusCode::NO_CONTENT)
}
