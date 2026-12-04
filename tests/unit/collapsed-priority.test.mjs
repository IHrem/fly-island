import assert from "node:assert/strict";
import test from "node:test";
import { placeCollapsedPriority } from "../../src/features/appearance/collapsedPriority.ts";

test("reorders displayed priorities without moving an uninstalled clock row", () => {
  const saved = ["agent", "centeredClock", "todo"];
  assert.deepEqual(placeCollapsedPriority(saved, ["todo", "agent"], ["centeredClock"]),
    ["todo", "centeredClock", "agent"]);
});

test("reorders all rows after the optional plugin is installed", () => {
  assert.deepEqual(placeCollapsedPriority(["agent", "todo", "centeredClock"],
    ["centeredClock", "todo", "agent"], []), ["centeredClock", "todo", "agent"]);
});
