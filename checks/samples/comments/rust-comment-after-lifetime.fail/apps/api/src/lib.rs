pub fn first<'a>(words: &'a [&'a str]) -> Option<&'a str> {
    words.first().copied() // the list is never empty
}
