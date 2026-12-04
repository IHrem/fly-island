import { useState, type FormEvent } from "react";
import { Check, Plus, X } from "lucide-react";
import { useTranslation } from "../../i18n";
import type { TodoItem } from "./types";
import { addSubtask, removeSubtask, toggleSubtask } from "./subtasks";
import "./TodoDetail.css";

/**
 * A task's own page, opened under its row: the steps it is made of and a note about it. Both
 * belong to the task and go out with the day's Markdown (markdown.ts).
 */
export function TodoDetail({
  todo,
  onChange,
  onClose,
}: {
  todo: TodoItem;
  /** The whole task's steps and note at once, so the list keeps one way of writing them. */
  onChange: (patch: Pick<TodoItem, "subtasks" | "note">) => void;
  onClose: () => void;
}) {
  const t = useTranslation();
  const labels = t.todo;
  const [draft, setDraft] = useState("");
  const subtasks = todo.subtasks ?? [];

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const title = draft.trim();
    if (!title) return;
    onChange({ subtasks: addSubtask(subtasks, title), note: todo.note });
    setDraft("");
  };

  return (
    <div className="todo-detail">
      <div className="todo-detail__head">
        <span className="todo-detail__label">{labels.subtasks}</span>
        <button className="todo-detail__close" type="button" aria-label={labels.closeDetail} onClick={onClose}>
          <X size={12} aria-hidden />
        </button>
      </div>
      {subtasks.length > 0 && (
        <ul className="todo-detail__list">
          {subtasks.map((subtask) => (
            <li className="todo-detail__subtask" key={subtask.id} data-done={subtask.completed || undefined}>
              <button
                className="todo-detail__check"
                type="button"
                aria-pressed={subtask.completed}
                aria-label={labels.actionOnTask(subtask.completed ? labels.markIncomplete : labels.complete, subtask.title)}
                onClick={() => onChange({ subtasks: toggleSubtask(subtasks, subtask.id), note: todo.note })}
              >
                {subtask.completed && <Check size={11} strokeWidth={2.6} aria-hidden />}
              </button>
              <span className="todo-detail__subtask-title">{subtask.title}</span>
              <button
                className="todo-detail__remove"
                type="button"
                aria-label={labels.removeSubtask(subtask.title)}
                onClick={() => onChange({ subtasks: removeSubtask(subtasks, subtask.id), note: todo.note })}
              >
                <X size={11} aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}
      <form className="todo-detail__add" onSubmit={submit}>
        <input
          className="todo-detail__input"
          value={draft}
          placeholder={labels.addSubtask}
          aria-label={labels.addSubtask}
          spellCheck={false}
          onChange={(event) => setDraft(event.currentTarget.value)}
        />
        <button className="todo-detail__submit" type="submit" aria-label={labels.addSubtask} disabled={!draft.trim()}>
          <Plus size={12} aria-hidden />
        </button>
      </form>
      <textarea
        className="todo-detail__note"
        value={todo.note ?? ""}
        placeholder={labels.notePlaceholder}
        aria-label={labels.notePlaceholder}
        spellCheck={false}
        rows={2}
        onChange={(event) => onChange({ subtasks: todo.subtasks, note: event.currentTarget.value })}
      />
    </div>
  );
}
