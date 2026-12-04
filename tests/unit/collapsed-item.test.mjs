import assert from "node:assert/strict";
import test from "node:test";
import { pickCollapsedItem } from "../../src/windows/island/collapsedItem.ts";

const TODO_FIRST = ["todo", "agent"];
const DEFAULT_ORDER = ["agent", "todo"];

test("a started todo ranked above the agent is what the collapsed island shows", () => {
  assert.equal(pickCollapsedItem(TODO_FIRST, { todo: true, agent: true }, true), "todo");
  // Ranked below, it still waits its turn.
  assert.equal(pickCollapsedItem(DEFAULT_ORDER, { todo: true, agent: true }, true), "agent");
});

test("with no todo started, the remaining count gives way to a running agent", () => {
  assert.equal(pickCollapsedItem(TODO_FIRST, { todo: true, agent: true }, false), "agent");
  assert.equal(pickCollapsedItem(["todo", "agent"], { todo: true, agent: true }, false), "agent");
});

test("an unstarted todo still shows when nothing else has anything", () => {
  assert.equal(pickCollapsedItem(TODO_FIRST, { todo: true, agent: false }, false), "todo");
  assert.equal(pickCollapsedItem(DEFAULT_ORDER, { todo: true, agent: false }, false), "todo");
});

test("nothing to show leaves the text place empty", () => {
  assert.equal(pickCollapsedItem(TODO_FIRST, { todo: false, agent: false }, false), null);
  assert.equal(pickCollapsedItem(DEFAULT_ORDER, { todo: false, agent: false }), null);
});

test("the centered clock fills the idle slot and yields to configured activity", () => {
  const priority = ["agent", "todo", "centeredClock"];
  const idle = { agent: false, todo: false, centeredClock: true };
  assert.equal(pickCollapsedItem(priority, idle), "centeredClock");
  assert.equal(pickCollapsedItem(priority, { ...idle, agent: true }), "agent");
  assert.equal(pickCollapsedItem(priority, { ...idle, todo: true }), "todo");
});
