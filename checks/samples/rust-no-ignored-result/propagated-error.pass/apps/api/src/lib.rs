use std::num::ParseIntError;

fn parse_count(raw: &str) -> Result<u32, ParseIntError> {
    raw.parse()
}

pub fn check(raw: &str) -> Result<u32, ParseIntError> {
    let count = parse_count(raw)?;
    Ok(count)
}
