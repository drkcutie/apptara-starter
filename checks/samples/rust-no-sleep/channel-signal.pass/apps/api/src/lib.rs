use std::sync::mpsc::{Receiver, RecvError};

pub fn wait_for_database(ready: &Receiver<()>) -> Result<(), RecvError> {
    ready.recv()
}
