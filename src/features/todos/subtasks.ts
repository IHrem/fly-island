import type { TodoItem, TodoSubtask } from "./types";

/** A task's steps are short lines; one longer than this is cut, as the island's rows are narrow. */
const MAX_SUBTASK_TITLE = 200;
/** A note is a few lines of context, not a document. */
const MAX_NOTE_LENGTH = 2000;

function createSubtaskId() {
  if (typeof window !== "undefined" && "crypto" in window && typeof window.crypto.randomUUID === "function") {
    return window.crypto.randomUUID();
  }

  return `sub-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

/** One step, or null when the stored value no longer names it. */
function normalizeSubtask(value: unknown): TodoSubtask | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const subtask = value as Record<string, unknown>;
  const title = typeof subtask.title === "string" ? subtask.title.trim().slice(0, MAX_SUBTASK_TITLE) : "";
  if (!title) return null;
  return {
    id: typeof subtask.id === "string" && subtask.id ? subtask.id : createSubtaskId(),
    title,
    completed: subtask.completed === true,
  };
}

/** The steps stored under a task; undefined when there are none, so a plain task stays small. */
export function normalizeSubtasks(value: unknown): TodoSubtask[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const subtasks = value.map(normalizeSubtask).filter((subtask): subtask is TodoSubtask => subtask !== null);
  return subtasks.length > 0 ? subtasks : undefined;
}

/** The task's note, trimmed; undefined when it says nothing. */
export function normalizeNote(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const note = value.replace(/\r\n?/g, "\n").trim().slice(0, MAX_NOTE_LENGTH);
  return note ? note : undefined;
}

export function addSubtask(subtasks: TodoSubtask[] | undefined, title: string): TodoSubtask[] {
  const text = title.trim().slice(0, MAX_SUBTASK_TITLE);
  if (!text) return subtasks ?? [];
  return [...(subtasks ?? []), { id: createSubtaskId(), title: text, completed: false }];
}

export function toggleSubtask(subtasks: TodoSubtask[] | undefined, id: string): TodoSubtask[] {
  return (subtasks ?? []).map((subtask) => subtask.id === id ? { ...subtask, completed: !subtask.completed } : subtask);
}

export function removeSubtask(subtasks: TodoSubtask[] | undefined, id: string): TodoSubtask[] {
  return (subtasks ?? []).filter((subtask) => subtask.id !== id);
}

/** How many of the task's steps are done, for the count beside its title. */
export function subtaskProgress(todo: TodoItem) {
  const subtasks = todo.subtasks ?? [];
  return { done: subtasks.filter((subtask) => subtask.completed).length, total: subtasks.length };
}
