pub fn parse_count(raw: &str) -> u32 {
    raw.parse().expect("count must be a number")
}
