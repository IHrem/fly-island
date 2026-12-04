/** What a typed line says, before it becomes a record. */
export type BorrowDraft = { item: string; quantity: number; borrower: string };

/** A quantity nobody would lend that many of; also the ceiling for a mistyped figure. */
const MAX_QUANTITY = 9999;

function parseQuantity(text: string | undefined): number {
  const digits = (text ?? "").replace(/[^\d]/g, "");
  if (!digits) return 1;
  const value = Number(digits);
  return Number.isFinite(value) && value > 0 ? Math.min(value, MAX_QUANTITY) : 1;
}

/**
 * Reads "物品，数量，借用人" from one line. Commas (either width), 、 and ; all separate the
 * three parts, and a line typed with spaces instead works too. A line naming only an item and
 * a borrower is one of that thing. Null when it names fewer than two parts.
 */
export function parseBorrowLine(text: string): BorrowDraft | null {
  const cleaned = text.replace(/[，、；;]/g, ",").trim();
  if (!cleaned) return null;

  let parts = cleaned.split(",").map((part) => part.trim()).filter(Boolean);
  if (parts.length < 2) parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length < 2) return null;

  const [item, ...rest] = parts;
  if (rest.length === 1) return { item, quantity: 1, borrower: rest[0] };

  const quantity = parseQuantity(rest[0]);
  // A borrower typed with spaces ("Zhang San") keeps them; a non-numeric middle part stays part
  // of the name instead of being read as a quantity.
  const borrower = /\d/.test(rest[0]) ? rest.slice(1).join(" ").trim() || rest[0] : rest.join(" ").trim();
  return { item, quantity, borrower };
}
