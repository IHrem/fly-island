import assert from "node:assert/strict";
import test from "node:test";
import { addSubtask, normalizeNote, normalizeSubtasks, removeSubtask, subtaskProgress, toggleSubtask } from "../../src/features/todos/subtasks.ts";
import { normalizeTodo, parseTodos } from "../../src/features/todos/normalize.ts";
import { formatTodosAsMarkdown, getTodoSignature } from "../../src/features/todos/markdown.ts";
import { parseDailyMarkdown } from "../../src/features/todos/parseDailyMarkdown.ts";

const step = (id, title, completed = false) => ({ id, title, completed });

test("stored steps are kept, cut to their titles, and dropped when unnamed", () => {
  assert.deepEqual(normalizeSubtasks([{ id: "a", title: "  写文档  ", completed: true }, { id: "b", title: "   " }, null, 7]), [
    { id: "a", title: "写文档", completed: true },
  ]);
  assert.equal(normalizeSubtasks([]), undefined);
  assert.equal(normalizeSubtasks("nope"), undefined);
  // A step that lost its id gets one, so ticking it still targets one row.
  assert.equal(normalizeSubtasks([{ title: "新的一步" }])[0].id.length > 0, true);
});

test("a note is trimmed, normalised to \\n and dropped when empty", () => {
  assert.equal(normalizeNote("  第一行\r\n第二行  "), "第一行\n第二行");
  assert.equal(normalizeNote("   "), undefined);
  assert.equal(normalizeNote(42), undefined);
});

test("adding, ticking and removing steps keeps the order and the others", () => {
  const one = addSubtask(undefined, "  第一步 ");
  assert.equal(one.length, 1);
  assert.equal(one[0].title, "第一步");
  const two = addSubtask(one, "第二步");
  assert.deepEqual(two.map((item) => item.title), ["第一步", "第二步"]);
  const ticked = toggleSubtask(two, two[1].id);
  assert.deepEqual(ticked.map((item) => item.completed), [false, true]);
  assert.deepEqual(toggleSubtask(ticked, two[1].id).map((item) => item.completed), [false, false]);
  assert.deepEqual(removeSubtask(ticked, two[0].id).map((item) => item.title), ["第二步"]);
  assert.deepEqual(addSubtask(two, "   "), two);
});

test("progress counts the ticked steps", () => {
  assert.deepEqual(subtaskProgress({ id: "t", title: "t", completed: false, createdAt: 1 }), { done: 0, total: 0 });
  assert.deepEqual(subtaskProgress({
    id: "t", title: "t", completed: false, createdAt: 1,
    subtasks: [step("a", "一", true), step("b", "二"), step("c", "三", true)],
  }), { done: 2, total: 3 });
});

test("a stored task reads its steps and note back, and older tasks stay as they were", () => {
  const stored = JSON.stringify([
    { id: "t1", title: "带详情", completed: false, createdAt: 5, subtasks: [{ id: "s1", title: "一步", completed: true }], note: "备注" },
    { id: "t2", title: "普通", completed: true, createdAt: 6 },
  ]);
  const [withDetail, plain] = parseTodos(stored);
  assert.deepEqual(withDetail.subtasks, [{ id: "s1", title: "一步", completed: true }]);
  assert.equal(withDetail.note, "备注");
  assert.equal("subtasks" in plain, false);
  assert.equal("note" in plain, false);
  assert.deepEqual(normalizeTodo({ title: "x" }).subtasks, undefined);
});

test("the day's markdown carries the steps and the note, and the signature follows them", () => {
  const todos = [{ id: "t", title: "上线", completed: false, createdAt: 1, subtasks: [step("s", "写文档", true)], note: "等设计" }];
  assert.equal(formatTodosAsMarkdown(todos), "- [ ] 上线\n  - [x] 写文档\n  > 等设计");
  const plain = [{ id: "t", title: "上线", completed: false, createdAt: 1 }];
  assert.notEqual(getTodoSignature("2026-12-03", todos, ""), getTodoSignature("2026-12-03", plain, ""));
});

test("the markdown a task wrote is the markdown the reader gives back", () => {
  const todos = [
    { id: "t1", title: "把音乐页重做一遍", completed: false, createdAt: 1,
      subtasks: [step("s1", "写好接口文档", true), step("s2", "发给小王确认")],
      note: "进度：等后端接口\n联系人小王" },
    { id: "t2", title: "回复邮件", completed: true, createdAt: 2 },
  ];
  const parsed = parseDailyMarkdown(formatTodosAsMarkdown(todos));
  assert.deepEqual(parsed.todos, [
    { title: "把音乐页重做一遍", completed: false,
      subtasks: [{ title: "写好接口文档", completed: true }, { title: "发给小王确认", completed: false }],
      note: "进度：等后端接口\n联系人小王" },
    { title: "回复邮件", completed: true },
  ]);
  // A task without steps or a note keeps its plain shape, so old files read the same.
  assert.deepEqual(parseDailyMarkdown("- [ ] 上线\n\n今日随记").todos, [{ title: "上线", completed: false }]);
  assert.equal(parseDailyMarkdown("- [ ] 上线\n\n今日随记").dailyNote, "今日随记");
});
