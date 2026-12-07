pub fn parse_count(raw: &str) -> Result<u32, String> {
    match raw.parse() {
        Ok(count) => Ok(count),
        Err(cause) => Err(format!("count must be a number: {cause}")),
    }
}
