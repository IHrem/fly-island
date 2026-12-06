//! Physical keyboard and mouse button state queries.

#[cfg(test)]
use windows::Win32::UI::Input::KeyboardAndMouse::{
    keybd_event, KEYBD_EVENT_FLAGS, KEYEVENTF_KEYUP,
};
use windows::Win32::UI::Input::KeyboardAndMouse::{
    GetAsyncKeyState, VIRTUAL_KEY, VK_CONTROL, VK_LBUTTON, VK_LWIN, VK_MENU, VK_RBUTTON, VK_RWIN,
};

/// Whether the left mouse button is physically held right now.
pub(crate) fn is_left_button_down() -> bool {
    is_key_down(VK_LBUTTON)
}

/// Whether the left or right mouse button is physically held right now.
pub(crate) fn is_any_button_down() -> bool {
    is_key_down(VK_LBUTTON) || is_key_down(VK_RBUTTON)
}

/// Whether Alt, Ctrl or a Windows key is physically held: a keyboard shortcut such
/// as Alt+Tab may be in progress.
pub(crate) fn is_shortcut_modifier_down() -> bool {
    [VK_MENU, VK_CONTROL, VK_LWIN, VK_RWIN]
        .into_iter()
        .any(is_key_down)
}

/// Synthesizes a key press for `key`; the screenshot tests drive hotkeys with it.
#[cfg(test)]
pub(crate) fn send_key_down(key: VIRTUAL_KEY) {
    send_key_event(key, KEYBD_EVENT_FLAGS(0));
}

/// Synthesizes a key release for `key`; the screenshot tests drive hotkeys with it.
#[cfg(test)]
pub(crate) fn send_key_up(key: VIRTUAL_KEY) {
    send_key_event(key, KEYEVENTF_KEYUP);
}

#[cfg(test)]
fn send_key_event(key: VIRTUAL_KEY, flags: KEYBD_EVENT_FLAGS) {
    // SAFETY: keybd_event takes only plain values and inserts the event into the
    // input stream; it reads no caller memory. Virtual-key codes fit in a u8.
    unsafe { keybd_event(key.0 as u8, 0, flags, 0) };
}

fn is_key_down(key: VIRTUAL_KEY) -> bool {
    // SAFETY: GetAsyncKeyState only reads global key state and accepts any key code.
    // The high bit (negative value) means the key is currently down.
    let state = unsafe { GetAsyncKeyState(i32::from(key.0)) };
    state < 0
}
