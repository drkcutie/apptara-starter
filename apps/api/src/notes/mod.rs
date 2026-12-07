mod create;
mod delete;
mod errors;
mod list;
mod models;
mod repository;
mod service;
mod update;

use sqlx::PgPool;
use utoipa_axum::router::OpenApiRouter;
use utoipa_axum::routes;

pub(crate) fn router() -> OpenApiRouter<PgPool> {
    OpenApiRouter::new()
        .routes(routes!(list::list_notes, create::create_note))
        .routes(routes!(update::update_note, delete::delete_note))
}
