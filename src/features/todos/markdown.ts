import type { TodoItem } from "./types";
import { withoutUpdateTodo } from "./updateTodo.ts";

/**
 * A task's steps and note go under it, indented, so the file reads as one document and the
 * daily note after the list stays untouched (parseDailyMarkdown reads the same shape back):
 *
 *   - [ ] 把音乐页重做一遍
 *     - [x] 画波形
 *     > 参考 Apple Music
 */
const STEP_INDENT = "  ";

export function getTodoSignature(date: string, todos: TodoItem[], dailyNote: string) {
  return JSON.stringify({
    date,
    todos: withoutUpdateTodo(todos).map((todo) => ({
      title: todo.title,
      completed: todo.completed,
      ...(todo.subtasks?.length ? { subtasks: todo.subtasks.map((subtask) => [subtask.title, subtask.completed]) } : {}),
      ...(todo.note ? { note: todo.note } : {}),
    })),
    dailyNote,
  });
}

function formatTodo(todo: TodoItem) {
  const lines = [`- [${todo.completed ? "x" : " "}] ${todo.title}`];
  for (const subtask of todo.subtasks ?? []) {
    lines.push(`${STEP_INDENT}- [${subtask.completed ? "x" : " "}] ${subtask.title}`);
  }
  // A note is a blockquote in the task, one line each; blank lines inside it are kept as ">".
  if (todo.note) {
    for (const line of todo.note.split("\n")) lines.push(`${STEP_INDENT}>${line ? ` ${line}` : ""}`);
  }
  return lines.join("\n");
}

export function formatTodosAsMarkdown(todos: TodoItem[]) {
  return withoutUpdateTodo(todos).map(formatTodo).join("\n");
}

export function formatTodoDocumentAsMarkdown(todos: TodoItem[], dailyNote: string) {
  const todoMarkdown = formatTodosAsMarkdown(todos);
  const dailyMarkdown = dailyNote.trimEnd();

  if (todoMarkdown && dailyMarkdown) {
    return `${todoMarkdown}\n\n${dailyMarkdown}`;
  }

  return todoMarkdown || dailyMarkdown;
}
