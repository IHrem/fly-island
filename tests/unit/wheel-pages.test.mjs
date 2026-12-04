import assert from "node:assert/strict";
import test from "node:test";
import { nextWheelPage, wheelPageOrder } from "../../src/windows/island/wheelPages.ts";

const features = { todo: true, borrow: true, music: true, shelf: false, qq: true, wechat: false, qqMail: false, agents: true, translation: false, pluginPages: [] };
const order = ["todo", "borrow", "music", "shelf", "translation"];

test("Header wheel follows the header: Agent, the enabled page dots, then messages", () => {
  assert.deepEqual(wheelPageOrder(order, features), ["agents", "todo", "borrow", "music", "qq"]);
});

test("a page dot that is switched off is skipped", () => {
  assert.deepEqual(wheelPageOrder(order, { ...features, borrow: false }), ["agents", "todo", "music", "qq"]);
  assert.deepEqual(wheelPageOrder(order, { ...features, translation: true }), ["agents", "todo", "borrow", "music", "translation", "qq"]);
});

test("the wheel steps one page and wraps round the ends", () => {
  const pages = ["agents", "todo", "qq"];
  assert.equal(nextWheelPage(pages, "todo", 1), "qq");
  assert.equal(nextWheelPage(pages, "qq", 1), "agents");
  assert.equal(nextWheelPage(pages, "agents", -1), "qq");
  assert.equal(nextWheelPage(pages, "settings", 1), "agents");
  assert.equal(nextWheelPage(["todo"], "todo", 1), null);
  assert.equal(nextWheelPage([], "todo", 1), null);
});

test("Header wheel includes native plugin pages in header order", () => {
  const pluginPages = [{ page: "plugin:device-battery" }, { page: "plugin:eye-care" }];
  const pages = wheelPageOrder(order, { ...features, pluginPages });
  assert.deepEqual(pages, ["agents", "todo", "borrow", "music", "plugin:device-battery", "plugin:eye-care", "qq"]);
  assert.equal(nextWheelPage(pages, "borrow", 1), "music");
  assert.equal(nextWheelPage(pages, "plugin:eye-care", 1), "qq");
  assert.equal(nextWheelPage(pages, "qq", -1), "plugin:eye-care");
});
