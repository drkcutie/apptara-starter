use std::num::ParseIntError;

pub fn parse_count(raw: &str) -> Result<u32, ParseIntError> {
    raw.parse()
}

pub fn first_title(titles: &[String]) -> Option<String> {
    titles.first().cloned()
}
