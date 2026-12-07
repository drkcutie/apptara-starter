pub fn count_words(text: &str) -> usize {
    let result = text.split_whitespace().count();
    result
}
