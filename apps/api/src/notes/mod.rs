mod error;
mod model;
mod repo;
mod routes;
mod service;

pub(crate) use service::seed_welcome_note;

use database::Database;
use utoipa_axum::router::OpenApiRouter;
use utoipa_axum::routes;

pub(crate) fn router() -> OpenApiRouter<Database> {
    OpenApiRouter::new()
        .routes(routes!(routes::list::handle, routes::create::handle))
        .routes(routes!(routes::update::handle, routes::delete::handle))
}
