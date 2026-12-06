//! What a sticker needs from the system: the bytes of the picture the user dropped, the finished
//! PNG on the clipboard (or on the disk), and, for an animated picture, the original file on the
//! clipboard so the animation survives the paste. The conversion itself happens in the webview
//! (src/features/stickers), whose decoders are broader than this crate's.

use std::path::{Path, PathBuf};

use base64::Engine as _;
use serde::Serialize;
use tauri::WebviewWindow;
use tauri_plugin_dialog::DialogExt;

/// The same list as `stickerImage.ts`; a picture either side accepts, the other does too.
const IMAGE_EXTENSIONS: &[&str] = &[
    "png", "apng", "jpg", "jpeg", "jpe", "jfif", "webp", "gif", "bmp", "dib", "avif", "svg", "ico",
    "cur",
];

/// The page's own limit (`STICKER_MAX_SOURCE_BYTES`): a larger file is not a sticker.
const MAX_SOURCE_BYTES: u64 = 48 * 1024 * 1024;

/// A dropped picture, ready for the webview to decode.
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct StickerSource {
    /// The file's name alone; the page shows it while converting.
    pub name: String,
    /// A type the blob can carry, so the webview's decoder knows what it is looking at.
    pub mime: String,
    /// The bytes, base64: an IPC payload of raw bytes would be an array of numbers.
    pub base64: String,
}

fn mime_of(path: &Path) -> &'static str {
    let extension = path
        .extension()
        .and_then(|value| value.to_str())
        .unwrap_or_default()
        .to_ascii_lowercase();
    match extension.as_str() {
        "png" | "apng" => "image/png",
        "jpg" | "jpeg" | "jpe" | "jfif" => "image/jpeg",
        "webp" => "image/webp",
        "gif" => "image/gif",
        "bmp" | "dib" => "image/bmp",
        "avif" => "image/avif",
        "svg" => "image/svg+xml",
        "ico" | "cur" => "image/x-icon",
        _ => "application/octet-stream",
    }
}

/// Whether the path names a picture the island converts.
pub(crate) fn is_image_path(path: &Path) -> bool {
    path.extension()
        .and_then(|value| value.to_str())
        .map(|extension| {
            IMAGE_EXTENSIONS
                .iter()
                .any(|allowed| extension.eq_ignore_ascii_case(allowed))
        })
        .unwrap_or(false)
}

/// A path the page may read: an existing picture, no larger than the limit.
fn readable_picture(path: &str) -> Result<PathBuf, String> {
    let path = PathBuf::from(path);
    if !is_image_path(&path) {
        return Err(format!("Not a picture: {}", path.display()));
    }
    let metadata = std::fs::metadata(&path).map_err(|error| format!("Cannot read {}: {error}", path.display()))?;
    if !metadata.is_file() {
        return Err(format!("Not a file: {}", path.display()));
    }
    if metadata.len() > MAX_SOURCE_BYTES {
        return Err(format!("Too large for a sticker: {}", path.display()));
    }
    Ok(path)
}

/// The dropped picture's bytes, base64, for the webview to decode into a canvas.
#[tauri::command]
pub async fn sticker_read_image(path: String) -> Result<StickerSource, String> {
    tauri::async_runtime::spawn_blocking(move || {
        let path = readable_picture(&path)?;
        let bytes = std::fs::read(&path).map_err(|error| format!("Cannot read {}: {error}", path.display()))?;
        let name = path
            .file_name()
            .and_then(|value| value.to_str())
            .unwrap_or("sticker")
            .to_string();
        Ok(StickerSource {
            name,
            mime: mime_of(&path).to_string(),
            base64: base64::engine::general_purpose::STANDARD.encode(bytes),
        })
    })
    .await
    .map_err(|error| error.to_string())?
}

fn decode_png(png: &str) -> Result<Vec<u8>, String> {
    let bytes = base64::engine::general_purpose::STANDARD
        .decode(png)
        .map_err(|error| format!("Bad sticker payload: {error}"))?;
    if bytes.is_empty() {
        return Err("The sticker is empty".into());
    }
    Ok(bytes)
}

/// Puts the finished PNG on the clipboard, so a chat window can paste it as a picture.
#[tauri::command]
pub async fn sticker_copy_image(png: String) -> Result<(), String> {
    let bytes = decode_png(&png)?;
    tauri::async_runtime::spawn_blocking(move || crate::screenshot::copy_png_to_clipboard(&bytes))
        .await
        .map_err(|error| format!("Copy task failed: {error}"))?
}

/// Puts the original file on the clipboard as a file: the only way an animation survives, since a
/// picture on the clipboard carries a single frame.
#[tauri::command]
pub async fn sticker_copy_file(path: String) -> Result<(), String> {
    tauri::async_runtime::spawn_blocking(move || {
        // `set_file_list_with` wants the paths as strings, and the check above already refused
        // anything that is not an existing picture small enough to be a sticker.
        let target = readable_picture(&path)?.to_string_lossy().into_owned();
        let _clipboard = clipboard_win::Clipboard::new_attempts(10)
            .map_err(|error| format!("Failed to open the clipboard: {error}"))?;
        clipboard_win::raw::set_file_list_with(&[target], clipboard_win::options::DoClear)
            .map_err(|error| format!("Failed to copy the file: {error}"))
    })
    .await
    .map_err(|error| format!("Copy task failed: {error}"))?
}

/// Saves the PNG where the user says; `Ok(None)` means they cancelled at the picker.
#[tauri::command]
pub async fn sticker_save_image(
    window: WebviewWindow,
    png: String,
    file_name: String,
) -> Result<Option<String>, String> {
    let bytes = decode_png(&png)?;
    tauri::async_runtime::spawn_blocking(move || {
        let picked = window
            .dialog()
            .file()
            .set_parent(&window)
            .set_title(file_name.clone())
            .add_filter("PNG", &["png"])
            .set_file_name(file_name.as_str())
            .blocking_save_file();
        let Some(picked) = picked else { return Ok(None) };
        let path = picked.into_path().map_err(|error| error.to_string())?;
        // The picker already asked about overwriting; the file is written as chosen.
        std::fs::write(&path, &bytes).map_err(|error| format!("Cannot save {}: {error}", path.display()))?;
        Ok(Some(path.to_string_lossy().into_owned()))
    })
    .await
    .map_err(|error| format!("Save task failed: {error}"))?
}

/// This module's Tauri commands; `lib.rs` chains them into one `generate_handler!`.
macro_rules! tauri_commands {
    ($next:ident [$($done:tt)*] $($rest:tt)*) => {
        $next!([$($done)*
            crate::stickers::sticker_read_image,
            crate::stickers::sticker_copy_image,
            crate::stickers::sticker_copy_file,
            crate::stickers::sticker_save_image,
        ] $($rest)*)
    };
}
pub(crate) use tauri_commands;

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn only_pictures_get_read() {
        assert!(is_image_path(Path::new("cat.PNG")));
        assert!(is_image_path(Path::new("cat.gif")));
        assert!(!is_image_path(Path::new("notes.txt")));
        assert!(!is_image_path(Path::new("no-extension")));
    }

    #[test]
    fn the_type_follows_the_extension() {
        assert_eq!(mime_of(Path::new("a.JPG")), "image/jpeg");
        assert_eq!(mime_of(Path::new("a.svg")), "image/svg+xml");
        assert_eq!(mime_of(Path::new("a.unknown")), "application/octet-stream");
    }

    #[test]
    fn a_missing_file_is_refused_with_its_name() {
        let error = readable_picture("does-not-exist.png").unwrap_err();
        assert!(error.contains("does-not-exist.png"));
        assert!(readable_picture("notes.txt").is_err());
    }

    #[test]
    fn an_empty_payload_is_not_a_sticker() {
        assert!(decode_png("").is_err());
        assert!(decode_png("not base64!!").is_err());
    }
}
