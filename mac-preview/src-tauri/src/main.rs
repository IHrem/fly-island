//! The Mac preview of fly-island.
//!
//! It loads the website's demo bundle (`web-demo/`, built to `dist-web-demo/`) in a native
//! window, so the island can be looked at on a Mac. There is no native side: `web-demo/mocks.ts`
//! answers every command the interface calls, with made-up messages, music and tasks. Nothing
//! here reads the system, so this is a look at the interface, not a working island.

fn main() {
    tauri::Builder::default()
        .run(tauri::generate_context!())
        .expect("failed to run the fly-island preview");
}
