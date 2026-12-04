export type MarkdownSubtask = { title: string; completed: boolean };

export type MarkdownTodo = {
  title: string;
  completed: boolean;
  /** Steps written under the task, indented; absent when it has none. */
  subtasks?: MarkdownSubtask[];
  /** The task's own note, written as an indented blockquote under it. */
  note?: string;
};

export type ParsedDailyMarkdown = {
  /** No leading task list means that the document cannot authorize deleting tasks. */
  todos: MarkdownTodo[] | null;
  dailyNote: string;
};

/** A step or a note sits inside a task: two spaces or a tab in, as markdown.ts writes them. */
const INDENT = "(?:[ ]{2,}|\\t)";
const INDENTED = new RegExp(`^${INDENT}`);
const INDENTED_STEP = new RegExp(`^${INDENT}[-*+]\\s+(.+?)\\s*$`);
const INDENTED_QUOTE = new RegExp(`^${INDENT}>\\s?(.*)$`);
const CHECKBOX = /^\[([ xX])\]\s+(.+)$/;

/** `[x] step` → its text and state, or null for a half-written checkbox. */
function readCheckbox(text: string) {
  const checkbox = CHECKBOX.exec(text);
  if (text.startsWith("[") && !checkbox) return null;
  const title = (checkbox ? checkbox[2] : text).trim();
  if (!title) return null;
  return { title, completed: checkbox ? checkbox[1].toLowerCase() === "x" : false };
}

/** The exported format has a leading list, then the daily note without a heading. */
export function parseDailyMarkdown(content: string): ParsedDailyMarkdown | null {
  const text = content.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  if (!text.trim() || /[\u0000\uFFFD]/u.test(text)) return null;
  const lines = text.split("\n");
  const todos: MarkdownTodo[] = [];
  let noteStart = lines.length;

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    if (!line.trim()) continue;
    // A step or a note belongs to the task above it; without one the document is not ours.
    if (INDENTED.test(line) && todos.length > 0) {
      const step = INDENTED_STEP.exec(line);
      const quote = step ? null : INDENTED_QUOTE.exec(line);
      if (step) {
        const subtask = readCheckbox(step[1]);
        if (!subtask) return null;
        const todo = todos[todos.length - 1];
        todo.subtasks = [...(todo.subtasks ?? []), subtask];
        continue;
      }
      if (quote) {
        const todo = todos[todos.length - 1];
        todo.note = todo.note === undefined ? quote[1] : `${todo.note}\n${quote[1]}`;
        continue;
      }
    }
    const item = /^\s*[-*+]\s+(.+?)\s*$/.exec(line);
    if (!item) {
      if (/^\s*[-*+]\s*$/.test(line)) return null;
      noteStart = index;
      break;
    }
    // A half-written/unsupported checkbox must not turn into a renamed task.
    const todo = readCheckbox(item[1]);
    if (!todo) return null;
    todos.push(todo);
  }

  return { todos: todos.length ? todos : null, dailyNote: lines.slice(noteStart).join("\n").trimEnd() };
}
