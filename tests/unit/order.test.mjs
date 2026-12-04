import assert from "node:assert/strict";
import test from "node:test";
import { crossedReorderMidpoint, moveItem, normalizeOrder } from "../../src/utils/order.ts";
import { normalizeSettings } from "../../src/features/appearance/settings.ts";

const ITEMS = ["agent", "todo", "centeredClock"];

test("a saved order keeps known items once, and gains the ones it lacks at the end", () => {
  assert.deepEqual(normalizeOrder(["todo", "agent"], ITEMS), ["todo", "agent", "centeredClock"]);
  assert.deepEqual(normalizeOrder(["todo", "todo", "x", 3, "agent"], ITEMS), ["todo", "agent", "centeredClock"]);
  assert.deepEqual(normalizeOrder("todo", ITEMS), ITEMS);
  assert.deepEqual(normalizeOrder(undefined, ITEMS), ITEMS);
});

test("moving an item puts it at the new index and leaves the rest in order", () => {
  assert.deepEqual(moveItem(ITEMS, "agent", 2), ["todo", "centeredClock", "agent"]);
  assert.deepEqual(moveItem(ITEMS, "todo", 0), ["todo", "agent", "centeredClock"]);
  assert.deepEqual(moveItem(ITEMS, "todo", 9), ["agent", "centeredClock", "todo"]);
  assert.equal(moveItem(ITEMS, "todo", 1), ITEMS);
  assert.equal(moveItem(ITEMS, "missing", 0), ITEMS);
});

test("crossing the target midpoint keeps unequal widths from swapping back on the same drag", () => {
  assert.equal(crossedReorderMidpoint(141, 100, 180, true), false);
  assert.equal(crossedReorderMidpoint(140, 100, 180, true), true);
  // The wider target moved 28px to the right when the narrow button was inserted before it.
  assert.equal(crossedReorderMidpoint(139, 128, 208, false), false);
  assert.equal(crossedReorderMidpoint(168, 128, 208, false), true);
});

test("the collapsed island's order and the page dots load with defaults", () => {
  const settings = normalizeSettings({});
  assert.deepEqual(settings.collapsedPriority, ["agent", "todo", "centeredClock"]);
  assert.deepEqual(settings.pageOrder, ["todo", "borrow", "shelf", "translation", "battery", "offWorkCountdown", "history"]);
  assert.equal(settings.batteryDisplayMode, "percent");
  assert.equal(normalizeSettings({ batteryDisplayMode: "remaining" }).batteryDisplayMode, "remaining");
  assert.equal(normalizeSettings({ batteryDisplayMode: "alternate" }).batteryDisplayMode, "percent", "a reading that no longer exists falls back to charge");
  assert.equal(settings.batteryHistoryEnabled, true);
  assert.equal(normalizeSettings({ batteryHistoryEnabled: false }).batteryHistoryEnabled, false);
  assert.equal(normalizeSettings({ batteryHistoryEnabled: "no" }).batteryHistoryEnabled, true);
  const saved = normalizeSettings({ collapsedPriority: ["todo"], pageOrder: ["shelf", "todo"] });
  assert.deepEqual(saved.collapsedPriority, ["todo", "agent", "centeredClock"]);
  assert.deepEqual(saved.pageOrder, ["shelf", "todo", "borrow", "translation", "battery", "offWorkCountdown", "history"]);
  const reordered = normalizeSettings({ collapsedLayout: ["battery", "text", "shelf"], collapsedHidden: ["battery", "centeredClock", "offWorkCountdown"] });
  assert.deepEqual(reordered.collapsedLayout, ["battery", "pulse", "todoIcon", "text", "centeredClock", "shelf", "mail", "agents", "clock", "weather", "offWorkCountdown"]);
  assert.deepEqual(reordered.collapsedHidden, ["battery", "centeredClock", "offWorkCountdown"]);
});

test("page buttons keep each supported style and default to icons", () => {
  assert.equal(normalizeSettings({}).pageButtonStyle, "icon");
  assert.equal(normalizeSettings({ pageButtonStyle: "capsule" }).pageButtonStyle, "capsule");
  assert.equal(normalizeSettings({ pageButtonStyle: "icon" }).pageButtonStyle, "icon");
  assert.equal(normalizeSettings({ pageButtonStyle: "iconLabel" }).pageButtonStyle, "iconLabel");
  assert.equal(normalizeSettings({ pageButtonStyle: "unknown" }).pageButtonStyle, "icon");
});
