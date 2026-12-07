use std::fmt;
use std::str::FromStr;

#[derive(Default)]
pub struct SettingsReader {
    missing: Vec<&'static str>,
    invalid: Vec<String>,
}

#[derive(Debug)]
pub struct SettingsError {
    missing: Vec<&'static str>,
    invalid: Vec<String>,
}

impl SettingsReader {
    #[must_use]
    pub fn from_environment() -> Self {
        Self::default()
    }

    pub fn text(&mut self, name: &'static str) -> String {
        match std::env::var(name)
            .ok()
            .filter(|value| !value.trim().is_empty())
        {
            Some(value) => value,
            None => {
                self.missing.push(name);
                String::new()
            }
        }
    }

    pub fn parsed<T: FromStr + Default>(&mut self, name: &'static str, expected: &str) -> T {
        let raw = self.text(name);
        if raw.is_empty() {
            return T::default();
        }
        raw.parse().unwrap_or_else(|_| {
            self.invalid
                .push(format!("{name} must be {expected}, got \"{raw}\""));
            T::default()
        })
    }

    pub fn finish<T>(self, settings: T) -> Result<T, SettingsError> {
        if self.missing.is_empty() && self.invalid.is_empty() {
            Ok(settings)
        } else {
            Err(SettingsError {
                missing: self.missing,
                invalid: self.invalid,
            })
        }
    }
}

impl fmt::Display for SettingsError {
    fn fmt(&self, formatter: &mut fmt::Formatter<'_>) -> fmt::Result {
        let mut problems = Vec::new();
        if !self.missing.is_empty() {
            problems.push(format!(
                "Missing required settings: {}. Set them in the environment; .env.example lists every name",
                self.missing.join(", ")
            ));
        }
        problems.extend(self.invalid.iter().cloned());
        write!(formatter, "{}.", problems.join(". "))
    }
}

impl std::error::Error for SettingsError {}
