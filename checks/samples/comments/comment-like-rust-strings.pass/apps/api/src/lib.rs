pub fn symbols<'a>(name: &'a str) -> [&'a str; 6] {
    let slash = '/';
    let quote = '\'';
    let escaped = "a \" // b";
    let raw = r#""// /* not a comment"#;
    let bytes = br"/* bytes */";
    let _ = (slash, quote, bytes);
    [
        name,
        escaped,
        raw,
        "/* text */",
        "https://example.com",
        "--",
    ]
}
