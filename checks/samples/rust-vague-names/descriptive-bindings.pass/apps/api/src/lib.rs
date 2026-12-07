pub fn count_words(text: &str) -> usize {
    let word_count = text.split_whitespace().count();
    word_count
}
