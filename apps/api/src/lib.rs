mod notes;

use app_error::AppError;
use auth::{TokenVerifier, require_identity};
use axum::Router;
use axum::http::{Method, Uri};
use axum::middleware::from_fn_with_state;
use database::Database;
use sqlx::PgPool;
use utoipa::openapi::security::{HttpAuthScheme, HttpBuilder, SecurityScheme};
use utoipa::{Modify, OpenApi};
use utoipa_axum::router::OpenApiRouter;

pub static MIGRATOR: sqlx::migrate::Migrator = sqlx::migrate!("./migrations");

#[derive(OpenApi)]
#[openapi(
    info(
        title = "api",
        description = "HTTP API for the apptara-starter web app"
    ),
    modifiers(&BearerToken),
    security(("bearerToken" = []))
)]
struct ApiDoc;

struct BearerToken;

impl Modify for BearerToken {
    fn modify(&self, openapi: &mut utoipa::openapi::OpenApi) {
        openapi
            .components
            .get_or_insert_with(utoipa::openapi::Components::new)
            .add_security_scheme(
                "bearerToken",
                SecurityScheme::Http(
                    HttpBuilder::new()
                        .scheme(HttpAuthScheme::Bearer)
                        .bearer_format("JWT")
                        .build(),
                ),
            );
    }
}

fn router() -> OpenApiRouter<Database> {
    OpenApiRouter::with_openapi(ApiDoc::openapi()).merge(notes::router())
}

pub fn app(pool: PgPool, verifier: TokenVerifier) -> Router {
    let (router, _) = router().split_for_parts();
    router
        .route_layer(from_fn_with_state(verifier, require_identity))
        .fallback(
            |method: Method, uri: Uri| async move { AppError::route_not_found(&method, &uri) },
        )
        .method_not_allowed_fallback(|method: Method, uri: Uri| async move {
            AppError::method_not_allowed(&method, &uri)
        })
        .with_state(Database::new(pool))
}

pub async fn seed(database: &Database) -> Result<(), Box<dyn std::error::Error + Send + Sync>> {
    Ok(notes::seed_welcome_note(database).await?)
}

pub async fn migrate(database: &Database) -> Result<(), sqlx::migrate::MigrateError> {
    database.migrate(&MIGRATOR).await
}

pub fn openapi() -> utoipa::openapi::OpenApi {
    router().into_openapi()
}
