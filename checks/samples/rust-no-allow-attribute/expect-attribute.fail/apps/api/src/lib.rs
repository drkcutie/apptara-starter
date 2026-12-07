#[expect(dead_code, reason = "used later")]
fn parse_count(raw: &str) -> u32 {
    raw.parse().unwrap_or(0)
}
