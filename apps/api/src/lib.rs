mod notes;

use app_error::AppError;
use axum::Router;
use axum::http::{Method, Uri};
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
    router
        .fallback(
            |method: Method, uri: Uri| async move { AppError::route_not_found(&method, &uri) },
        )
        .method_not_allowed_fallback(|method: Method, uri: Uri| async move {
            AppError::method_not_allowed(&method, &uri)
        })
        .with_state(pool)
}

pub fn openapi() -> utoipa::openapi::OpenApi {
    router().into_openapi()
}
