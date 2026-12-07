mod error;
mod model;
mod repo;
mod routes;

pub(crate) fn router() -> Vec<&'static str> {
    vec![routes::list::PATH]
}
