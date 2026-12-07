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
