use serde_json::{Value, json};

#[test]
fn requires_a_bearer_token_on_note_endpoints() -> Result<(), Box<dyn std::error::Error>> {
    let document: Value = serde_json::from_str(&api::openapi().to_json()?)?;

    assert_eq!(
        document["components"]["securitySchemes"]["bearerToken"],
        json!({ "type": "http", "scheme": "bearer", "bearerFormat": "JWT" })
    );
    assert_eq!(document["security"], json!([{ "bearerToken": [] }]));
    for (path, method) in [
        ("/notes", "get"),
        ("/notes", "post"),
        ("/notes/{id}", "put"),
        ("/notes/{id}", "delete"),
    ] {
        assert_eq!(
            document["paths"][path][method]["responses"]["401"]["content"]["application/json"]["schema"],
            json!({ "$ref": "#/components/schemas/ErrorBody" }),
            "{method} {path} documents the 401 reply"
        );
    }
    Ok(())
}
