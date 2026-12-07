use serde_json::{Value, json};

#[test]
fn describes_list_notes_endpoint() -> Result<(), Box<dyn std::error::Error>> {
    let document: Value = serde_json::from_str(&api::openapi().to_json()?)?;

    assert_eq!(
        document["paths"]["/notes"]["get"]["operationId"],
        json!("listNotes")
    );
    assert_eq!(
        document["paths"]["/notes"]["get"]["responses"]["200"]["content"]["application/json"]["schema"],
        json!({ "type": "array", "items": { "$ref": "#/components/schemas/Note" } })
    );
    assert_eq!(
        document["paths"]["/notes"]["get"]["description"],
        json!("Lists every Note, newest first.")
    );
    assert_eq!(
        document["paths"]["/notes"]["get"]["responses"]["200"]["description"],
        json!("All Notes, newest first")
    );
    assert_eq!(
        document["components"]["schemas"]["Note"]["required"],
        json!(["id", "title", "body", "createdAt"])
    );
    Ok(())
}

#[test]
fn describes_note_changing_endpoints_with_the_shared_error_body()
-> Result<(), Box<dyn std::error::Error>> {
    let document: Value = serde_json::from_str(&api::openapi().to_json()?)?;
    let error_body = json!({ "$ref": "#/components/schemas/ErrorBody" });

    assert_eq!(
        document["paths"]["/notes"]["post"]["operationId"],
        json!("createNote")
    );
    assert_eq!(
        document["paths"]["/notes/{id}"]["put"]["operationId"],
        json!("updateNote")
    );
    assert_eq!(
        document["paths"]["/notes/{id}"]["delete"]["operationId"],
        json!("deleteNote")
    );
    assert_eq!(
        document["paths"]["/notes/{id}"]["put"]["responses"]["404"]["content"]["application/json"]
            ["schema"],
        error_body
    );
    assert_eq!(
        document["paths"]["/notes"]["post"]["responses"]["422"]["content"]["application/json"]["schema"],
        error_body
    );
    assert_eq!(
        document["components"]["schemas"]["NoteInput"]["required"],
        json!(["title", "body"])
    );
    Ok(())
}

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
