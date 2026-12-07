#[must_use]
pub fn keep(title: String) -> &'static str {
    Box::leak(title.into_boxed_str())
}
