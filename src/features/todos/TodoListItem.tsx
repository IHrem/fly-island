import { useRef, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";
import { Check, GripVertical, ListTree, Trash2 } from "lucide-react";
import { useTranslation } from "../../i18n";
import { getTodoTitleLineCount } from "../../utils/text";
import type { TodoItem } from "./types";
import { isUpdateTodo } from "./updateTodo";
import { UpdateTodoAction } from "./UpdateTodoAction";
import { TodoTitleEditor } from "./TodoTitleEditor";
import { TodoStartControl } from "./TodoStartControl";
import { TodoTimerActions } from "./TodoTimerActions";
import { TodoDetail } from "./TodoDetail";
import { subtaskProgress } from "./subtasks";
import { isTodoTimerEndingSoon, todoMinutes, type TodoDuration, type TodoDurations, type TodoTimer } from "./timer";
import "./TodoListItem.css";

export function TodoListItem({
  todo,
  isTodayMode,
  isActive,
  timer = null,
  durations = {},
  onDurationChange = () => {},
  todoTimerEnabled = false,
  timerReminder = false,
  canReorder,
  isDragging,
  isEditing,
  detailOpen = false,
  titleDraft,
  onTitleDraftChange,
  onCommitEdit,
  onCancelEdit,
  onStartEdit,
  onToggle,
  onStart,
  onDelete,
  onToggleDetail,
  onDetailChange,
  onDragStart,
}: {
  todo: TodoItem;
  isTodayMode: boolean;
  isActive: boolean;
  timer?: TodoTimer | null;
  durations?: TodoDurations;
  onDurationChange?: (id: string, minutes: number) => void;
  todoTimerEnabled?: boolean;
  /** The setter also asks how long before the end to remind (todoTimerReminder). */
  timerReminder?: boolean;
  canReorder: boolean;
  isDragging: boolean;
  isEditing: boolean;
  /** The task's steps and note are open under its row. */
  detailOpen?: boolean;
  titleDraft: string;
  onTitleDraftChange: (value: string) => void;
  onCommitEdit: () => void;
  onCancelEdit: () => void;
  onStartEdit: (todo: TodoItem) => void;
  onToggle: (id: string) => void;
  onStart: (id: string, duration?: TodoDuration, remindMinutes?: number) => void;
  onDelete: (id: string) => void;
  onToggleDetail: (id: string) => void;
  onDetailChange: (id: string, patch: Pick<TodoItem, "subtasks" | "note">) => void;
  onDragStart: (event: ReactPointerEvent<HTMLButtonElement>, todoId: string) => void;
}) {
  const t = useTranslation();
  const titleLineCount = getTodoTitleLineCount(todo.title);
  const startButton = useRef<HTMLButtonElement>(null);
  const activeTimer = todoTimerEnabled && isActive ? timer : null;
  const progress = subtaskProgress(todo);

  return (
    <div
      className={[
        "todo-item",
        todo.completed ? "todo-item--done" : "",
        isActive ? "todo-item--active" : "",
        activeTimer && isTodoTimerEndingSoon(activeTimer) ? "todo-item--ending" : "",
        canReorder ? "todo-item--reorderable" : "",
        isDragging ? "todo-item--dragging" : "",
        detailOpen ? "todo-item--detailed" : "",
        !isTodayMode ? "todo-item--readonly" : "",
      ]
        .filter(Boolean)
        .join(" ")}
      role="listitem"
      data-todo-id={todo.id}
      style={
        {
          "--todo-title-min-height": `${titleLineCount * 19}px`,
        } as CSSProperties
      }
    >
      <button
        className="todo-check"
        type="button"
        aria-pressed={todo.completed}
        disabled={!isTodayMode}
        aria-label={t.todo.actionOnTask(
          todo.completed ? t.todo.markIncomplete : t.todo.complete,
          todo.title,
        )}
        onClick={() => onToggle(todo.id)}
      >
        {todo.completed && <Check size={14} strokeWidth={2.5} />}
      </button>
      {isTodayMode && isEditing ? (
        <TodoTitleEditor
          value={titleDraft}
          label={t.todo.editTitle}
          onChange={onTitleDraftChange}
          onCommit={onCommitEdit}
          onCancel={onCancelEdit}
        />
      ) : isTodayMode ? (
        <div className="todo-title-cell">
          <button
            className="todo-title todo-title--editable"
            type="button"
            onClick={() => onStartEdit(todo)}
          >
            {todo.title}
          </button>
          <button
            className={`todo-detail-toggle${detailOpen ? " todo-detail-toggle--open" : ""}`}
            type="button"
            aria-expanded={detailOpen}
            aria-label={t.todo.detailOf(todo.title)}
            title={t.todo.detailOf(todo.title)}
            onClick={() => onToggleDetail(todo.id)}
          >
            <ListTree size={13} strokeWidth={2.2} aria-hidden />
            {progress.total > 0 && <span className="todo-detail-toggle__count">{progress.done}/{progress.total}</span>}
            {todo.note && <span className="todo-detail-toggle__note" aria-hidden />}
          </button>
        </div>
      ) : (
        <span className="todo-title">{todo.title}</span>
      )}
      {isTodayMode && (
        <>
          {isUpdateTodo(todo) ? <UpdateTodoAction /> : <TodoStartControl
            todo={todo}
            isActive={isActive}
            activeTimer={activeTimer}
            timerEnabled={todoTimerEnabled}
            timerReminder={timerReminder}
            minutes={todoMinutes(durations, todo.id)}
            startRef={startButton}
            onStart={onStart}
            onDurationChange={(minutes) => onDurationChange(todo.id, minutes)}
          />}
          <button
            className="todo-delete"
            type="button"
            aria-label={t.todo.deleteTask(todo.title)}
            onClick={() => onDelete(todo.id)}
          >
            <Trash2 size={14} strokeWidth={2.2} />
          </button>
          {canReorder && (
            <button
              className="todo-drag-handle"
              type="button"
              aria-label={t.todo.reorderTask(todo.title)}
              disabled={isEditing}
              onPointerDown={(event) => onDragStart(event, todo.id)}
            >
              <GripVertical size={15} strokeWidth={2.4} />
            </button>
          )}
          {activeTimer?.notified && (
            <TodoTimerActions onComplete={() => onToggle(todo.id)}
              onRepeat={() => onStart(todo.id, activeTimer.durationMinutes, activeTimer.remindMinutes ?? 0)} />
          )}
        </>
      )}
      {isTodayMode && detailOpen && (
        <TodoDetail todo={todo} onChange={(patch) => onDetailChange(todo.id, patch)} onClose={() => onToggleDetail(todo.id)} />
      )}
    </div>
  );
}
