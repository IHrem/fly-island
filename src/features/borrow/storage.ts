import { readString, writeString } from "../../lib/storage.ts";
import type { BorrowRecord } from "./types";

export const BORROW_STORAGE_KEY = "fly-island-borrow-records";

/** A stored row, dropped unless it still names an item and a borrower. */
function normalizeRecord(value: unknown): BorrowRecord | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const record = value as Record<string, unknown>;
  const item = typeof record.item === "string" ? record.item.trim() : "";
  const borrower = typeof record.borrower === "string" ? record.borrower.trim() : "";
  const id = typeof record.id === "string" ? record.id.trim() : "";
  if (!item || !borrower || !id) return null;
  const quantity = typeof record.quantity === "number" && Number.isFinite(record.quantity) && record.quantity > 0
    ? Math.floor(record.quantity) : 1;
  const returned = record.returned === true;
  return {
    id,
    item,
    quantity,
    borrower,
    returned,
    createdAt: typeof record.createdAt === "number" && Number.isFinite(record.createdAt) ? record.createdAt : 0,
    ...(returned && typeof record.returnedAt === "number" && Number.isFinite(record.returnedAt)
      ? { returnedAt: record.returnedAt } : {}),
  };
}

export function parseBorrowRecords(saved: string | null): BorrowRecord[] {
  if (!saved) return [];
  try {
    const parsed: unknown = JSON.parse(saved);
    if (!Array.isArray(parsed)) return [];
    return parsed.map(normalizeRecord).filter((record): record is BorrowRecord => record !== null);
  } catch {
    return [];
  }
}

export function loadBorrowRecords(): BorrowRecord[] {
  return parseBorrowRecords(readString(BORROW_STORAGE_KEY));
}

export function saveBorrowRecords(records: BorrowRecord[]) {
  writeString(BORROW_STORAGE_KEY, JSON.stringify(records));
}
