#![allow(clippy::all)]

pub fn parse_count(raw: &str) -> u32 {
    raw.parse().unwrap_or(0)
}
