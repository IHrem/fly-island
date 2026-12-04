import { useCallback, useEffect, useState } from "react";
import { parseBorrowLine } from "./parse";
import { loadBorrowRecords, saveBorrowRecords } from "./storage";
import type { BorrowRecord } from "./types";

function createRecordId() {
  return `borrow-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/** The lend-out list: newest first, ticked once the borrower returns the thing. */
export function useBorrowRecords() {
  const [records, setRecords] = useState<BorrowRecord[]>(loadBorrowRecords);
  useEffect(() => saveBorrowRecords(records), [records]);

  /** False when the line named no item and no borrower, so the panel can say how to write one. */
  const addRecord = useCallback((text: string) => {
    const draft = parseBorrowLine(text);
    if (!draft) return false;
    setRecords((current) => [{ ...draft, id: createRecordId(), returned: false, createdAt: Date.now() }, ...current]);
    return true;
  }, []);

  const toggleReturned = useCallback((id: string) => {
    setRecords((current) => current.map((record) => record.id !== id ? record : record.returned
      ? { ...record, returned: false, returnedAt: undefined }
      : { ...record, returned: true, returnedAt: Date.now() }));
  }, []);

  const removeRecord = useCallback((id: string) => {
    setRecords((current) => current.filter((record) => record.id !== id));
  }, []);

  return { records, addRecord, toggleReturned, removeRecord };
}
