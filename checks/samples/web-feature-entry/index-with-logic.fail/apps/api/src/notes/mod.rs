mod error;
mod model;
mod repo;
mod routes;
mod service;

pub(crate) fn router() -> Vec<&'static str> {
    vec![routes::list::PATH]
}
