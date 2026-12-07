use std::num::TryFromIntError;

pub fn page_size(requested: u64) -> Result<u32, TryFromIntError> {
    u32::try_from(requested)
}

pub fn total(count: u32) -> u64 {
    u64::from(count)
}
