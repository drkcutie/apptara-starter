mod error;
mod model;
mod repo;
mod routes;
mod service;

pub fn router() -> Vec<&'static str> {
    vec![routes::list::PATH]
}
