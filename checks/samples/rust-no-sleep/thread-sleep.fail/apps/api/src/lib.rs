use std::time::Duration;

pub fn wait_for_database() {
    std::thread::sleep(Duration::from_millis(500));
}
