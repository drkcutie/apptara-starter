mod error;
mod model;
mod repo;
mod routes;
mod service;

use sqlx::PgPool;
use utoipa_axum::router::OpenApiRouter;
use utoipa_axum::routes;

pub(crate) fn router() -> OpenApiRouter<PgPool> {
    OpenApiRouter::new()
        .routes(routes!(
            routes::list::list_notes,
            routes::create::create_note
        ))
        .routes(routes!(
            routes::update::update_note,
            routes::delete::delete_note
        ))
}
