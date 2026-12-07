use std::num::ParseIntError;

fn parse_count(raw: &str) -> Result<u32, ParseIntError> {
    raw.parse()
}

pub fn check(raw: &str) {
    parse_count(raw).ok();
}
