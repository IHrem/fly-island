import assert from "node:assert/strict";
import test from "node:test";
import {
  buildShortcutFromEvent,
  isEditableTarget,
  normalizeShortcut,
  normalizeShortcutKeyLabel,
} from "../../src/utils/shortcut.ts";

const key = (k, mods = {}) => ({ key: k, ctrlKey: false, altKey: false, shiftKey: false, metaKey: false, ...mods });

test("key labels are normalized for display", () => {
  assert.equal(normalizeShortcutKeyLabel("v"), "V");
  assert.equal(normalizeShortcutKeyLabel("Spacebar"), "Space");
  assert.equal(normalizeShortcutKeyLabel(" "), "Space");
  assert.equal(normalizeShortcutKeyLabel("Escape"), "Esc");
  assert.equal(normalizeShortcutKeyLabel("ArrowLeft"), "Left");
  assert.equal(normalizeShortcutKeyLabel("F5"), "F5");
});

test("a recorded key event becomes the shortcut the app stores", () => {
  assert.equal(buildShortcutFromEvent(key("v", { ctrlKey: true, shiftKey: true })), "Ctrl+Shift+V");
  assert.equal(buildShortcutFromEvent(key("x", { metaKey: true, altKey: true, ctrlKey: true })), "Ctrl+Alt+Win+X");
  assert.equal(buildShortcutFromEvent(key(" ", { ctrlKey: true })), "Ctrl+Space", "the space key records as Space");
  assert.equal(buildShortcutFromEvent(key("x")), null, "a shortcut needs a modifier");
  assert.equal(buildShortcutFromEvent(key("Control", { ctrlKey: true })), null, "a lone modifier is not a shortcut");
});

test("the physical key wins over what the layout or an input method reports", () => {
  assert.equal(buildShortcutFromEvent({ ...key("!", { ctrlKey: true, shiftKey: true }), code: "Digit1" }), "Ctrl+Shift+1");
  assert.equal(buildShortcutFromEvent({ ...key("Process", { ctrlKey: true, altKey: true }), code: "KeyT" }), "Ctrl+Alt+T");
  assert.equal(buildShortcutFromEvent({ ...key("?", { ctrlKey: true, shiftKey: true }), code: "Slash" }), "Ctrl+Shift+/");
  assert.equal(buildShortcutFromEvent({ ...key(" ", { altKey: true }), code: "Space" }), "Alt+Space");
  assert.equal(buildShortcutFromEvent({ ...key("F5", { ctrlKey: true }), code: "F5" }), "Ctrl+F5");
  assert.equal(buildShortcutFromEvent({ ...key("Process", { ctrlKey: true }), code: "" }), null, "an unknown key records nothing");
});

test("a stored shortcut is read back in one shape, or falls back", () => {
  assert.equal(normalizeShortcut(" shift + control + v "), "Ctrl+Shift+V");
  assert.equal(normalizeShortcut("cmd+option+Space"), "Alt+Win+Space");
  assert.equal(normalizeShortcut("Ctrl+A+B"), "Ctrl+A");
  for (const value of [undefined, "", "   ", "V", "Ctrl+Shift"]) {
    assert.equal(normalizeShortcut(value), "", String(value));
    assert.equal(normalizeShortcut(value, "Ctrl+Shift+V"), "Ctrl+Shift+V", String(value));
  }
});

test("editable targets are told apart from the rest of the window", () => {
  const saved = { HTMLElement: globalThis.HTMLElement, HTMLInputElement: globalThis.HTMLInputElement, HTMLTextAreaElement: globalThis.HTMLTextAreaElement, HTMLSelectElement: globalThis.HTMLSelectElement };
  class HTMLElement { isContentEditable = false; }
  class HTMLInputElement extends HTMLElement {}
  class HTMLTextAreaElement extends HTMLElement {}
  class HTMLSelectElement extends HTMLElement {}
  Object.assign(globalThis, { HTMLElement, HTMLInputElement, HTMLTextAreaElement, HTMLSelectElement });
  try {
    assert.equal(isEditableTarget(null), false);
    assert.equal(isEditableTarget(new HTMLElement()), false);
    assert.equal(isEditableTarget(new HTMLInputElement()), true);
    assert.equal(isEditableTarget(new HTMLTextAreaElement()), true);
    assert.equal(isEditableTarget(new HTMLSelectElement()), true);
    const editable = new HTMLElement();
    editable.isContentEditable = true;
    assert.equal(isEditableTarget(editable), true);
  } finally {
    for (const [name, value] of Object.entries(saved)) {
      if (value === undefined) delete globalThis[name];
      else globalThis[name] = value;
    }
  }
});
