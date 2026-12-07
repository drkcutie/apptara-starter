use std::sync::Arc;

#[must_use]
pub fn keep(title: String) -> Arc<str> {
    Arc::from(title)
}
