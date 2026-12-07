#[derive(Debug, Clone)]
pub struct Count(pub u32);

#[must_use]
pub fn parse_count(raw: &str) -> Count {
    Count(raw.parse().unwrap_or(0))
}
