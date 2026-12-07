use std::error::Error;

fn main() -> Result<(), Box<dyn Error>> {
    let output_path = std::env::args()
        .nth(1)
        .ok_or("usage: openapi <output-path>")?;
    let document = api::openapi().to_pretty_json()?;
    std::fs::write(output_path, format!("{document}\n"))?;
    Ok(())
}
