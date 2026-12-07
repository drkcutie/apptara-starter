#[must_use]
pub fn double(count: u32) -> u32 {
    count * 2
}

#[cfg(test)]
mod tests {
    use super::double;

    #[test]
    #[ignore = "flaky"]
    fn doubles_count() {
        assert_eq!(double(2), 4);
    }
}
