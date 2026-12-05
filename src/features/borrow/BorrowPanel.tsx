import { Check, Plus, X } from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";
import { useTranslation } from "../../i18n";
import { parseBorrowLine } from "./parse";
import type { BorrowRecord } from "./types";
import "./BorrowPanel.css";

/**
 * The borrow page: one line adds a record ("物品，数量，借用人"), and the checkbox on a row
 * marks it returned. Rows keep the order they were added in, newest first. The island sizes
 * itself around the rows (windows/island/expandedHeight.ts); the list scrolls past that.
 */
export function BorrowPanel({
  records,
  onAdd,
  onToggleReturned,
  onRemove,
}: {
  records: BorrowRecord[];
  /** False when the line could not be read, so the panel shows the format. */
  onAdd: (text: string) => boolean;
  onToggleReturned: (id: string) => void;
  onRemove: (id: string) => void;
}) {
  const t = useTranslation();
  const labels = t.borrow;
  const [draft, setDraft] = useState("");
  const [error, setError] = useState(false);
  const pending = useMemo(() => records.filter((record) => !record.returned).length, [records]);
  const liveDraft = useMemo(() => (draft.trim() ? parseBorrowLine(draft) : null), [draft]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!draft.trim()) return;
    if (onAdd(draft)) {
      setDraft("");
      setError(false);
      return;
    }
    setError(true);
  };

  return (
    <section className="borrow-panel" aria-label={labels.title}>
      <div className="borrow-panel__head">
        <h2 className="borrow-panel__title">{labels.title}</h2>
        {records.length > 0 && <span className="borrow-panel__summary">{labels.summary(pending, records.length)}</span>}
      </div>
      <form className="borrow-panel__add" onSubmit={submit}>
        <input
          className="borrow-panel__input"
          value={draft}
          onChange={(event) => {
            setDraft(event.target.value);
            if (error) setError(false);
          }}
          placeholder={labels.placeholder}
          aria-label={labels.placeholder}
          aria-invalid={error || undefined}
          spellCheck={false}
        />
        <button className="borrow-panel__submit" type="submit" aria-label={labels.add} disabled={!draft.trim()}>
          <Plus size={14} aria-hidden />
        </button>
      </form>
      {error && <p className="borrow-panel__error" role="alert">{labels.errorFormat}</p>}
      {!error && draft.trim() && (
        <p className="borrow-panel__live-hint" data-valid={liveDraft ? "true" : undefined}>
          {liveDraft ? labels.livePreview(liveDraft.item, liveDraft.quantity, liveDraft.borrower) : labels.liveNeedMore}
        </p>
      )}

      {records.length === 0
        ? (
          <div className="borrow-panel__empty">
            <p className="borrow-panel__empty-title">{labels.empty}</p>
            <p className="borrow-panel__hint">{labels.hint}</p>
          </div>
        )
        : (
          <>
            <div className="borrow-columns" aria-hidden>
              <span /><span>{labels.columns.item}</span><span>{labels.columns.quantity}</span>
              <span>{labels.columns.borrower}</span><span />
            </div>
            <ul className="borrow-list">
              {records.map((record) => (
                <li key={record.id} className="borrow-row" data-returned={record.returned || undefined}>
                  <button
                    className="borrow-row__check"
                    type="button"
                    aria-pressed={record.returned}
                    onClick={() => onToggleReturned(record.id)}
                    aria-label={record.returned ? labels.markPending : labels.markReturned}
                    title={record.returned ? labels.returned : labels.pending}
                  >
                    {record.returned && <Check size={12} aria-hidden />}
                  </button>
                  <span className="borrow-row__item">{record.item}</span>
                  <span className="borrow-row__quantity">×{record.quantity}</span>
                  <span className="borrow-row__borrower">{record.borrower}</span>
                  <button
                    className="borrow-row__remove"
                    type="button"
                    onClick={() => onRemove(record.id)}
                    aria-label={labels.remove}
                  >
                    <X size={12} aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
    </section>
  );
}
