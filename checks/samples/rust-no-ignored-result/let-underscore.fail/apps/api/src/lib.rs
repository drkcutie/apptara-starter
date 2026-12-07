use std::num::ParseIntError;

fn parse_count(raw: &str) -> Result<u32, ParseIntError> {
    raw.parse()
}

pub fn check(raw: &str) {
    let _ = parse_count(raw);
}
