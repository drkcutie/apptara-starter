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
        .routes(routes!(routes::list::handle, routes::create::handle))
        .routes(routes!(routes::update::handle, routes::delete::handle))
}
