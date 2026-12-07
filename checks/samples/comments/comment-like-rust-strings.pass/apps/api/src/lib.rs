pub fn symbols<'a>(name: &'a str) -> ([&'a str; 6], char, char, &'static [u8]) {
    let slash = '/';
    let quote = '\'';
    let escaped = "a \" // b";
    let raw = r#""// /* not a comment"#;
    let bytes = br"/* bytes */";
    (
        [
            name,
            escaped,
            raw,
            "/* text */",
            "https://example.com",
            "--",
        ],
        slash,
        quote,
        bytes,
    )
}
