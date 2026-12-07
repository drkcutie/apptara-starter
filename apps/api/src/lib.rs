mod app_error;
mod notes;

use axum::Router;
use sqlx::PgPool;
use utoipa::OpenApi;
use utoipa_axum::router::OpenApiRouter;

pub static MIGRATOR: sqlx::migrate::Migrator = sqlx::migrate!("./migrations");

#[derive(OpenApi)]
#[openapi(info(
    title = "api",
    description = "HTTP API for the apptara-starter web app"
))]
struct ApiDoc;

fn router() -> OpenApiRouter<PgPool> {
    OpenApiRouter::with_openapi(ApiDoc::openapi()).merge(notes::router())
}

pub fn app(pool: PgPool) -> Router {
    let (router, _) = router().split_for_parts();
    router.with_state(pool)
}

pub fn openapi() -> utoipa::openapi::OpenApi {
    router().into_openapi()
}
