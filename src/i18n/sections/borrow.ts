export type BorrowText = {
  title: string;
  /** The add field: "物品，数量，借用人". */
  placeholder: string;
  add: string;
  /** What the field accepts, shown under the list while it is empty. */
  hint: string;
  /** The input named no item, no quantity or no borrower. */
  errorFormat: string;
  columns: { item: string; quantity: string; borrower: string };
  /** The checkbox on a record still out. */
  pending: string;
  /** The checkbox on a record that came back. */
  returned: string;
  markReturned: string;
  markPending: string;
  remove: string;
  empty: string;
  summary: (pending: number, total: number) => string;
  /** Live preview of the parsed input before submitting. */
  livePreview: (item: string, quantity: number, borrower: string) => string;
  /** Gentle hint while typing when fewer than two parts are entered. */
  liveNeedMore: string;
};

export const zhCN: BorrowText = {
  title: "物品借还",
  placeholder: "物品，数量，借用人",
  add: "添加",
  hint: "按「物品，数量，借用人」填写，逗号、空格都行。勾上就是已归还。",
  errorFormat: "请按「物品，数量，借用人」填写，例如：投影仪，1，张三",
  columns: { item: "物品", quantity: "数量", borrower: "借用人" },
  pending: "未归还",
  returned: "已归还",
  markReturned: "标记为已归还",
  markPending: "标记为未归还",
  remove: "删除这条记录",
  empty: "还没有借出记录",
  summary: (pending, total) => `未归还 ${pending} 件，共 ${total} 条`,
  livePreview: (item, quantity, borrower) => `将记录：${item} ×${quantity} → ${borrower}`,
  liveNeedMore: "继续输入「数量，借用人」或「借用人」，例如：投影仪，1，张三",
};

export const en: BorrowText = {
  title: "Borrowed items",
  placeholder: "Item, quantity, borrower",
  add: "Add",
  hint: "Write it as item, quantity, borrower — commas or spaces. Tick a row once it is back.",
  errorFormat: "Write it as item, quantity, borrower, for example: Projector, 1, Alex",
  columns: { item: "Item", quantity: "Qty", borrower: "Borrower" },
  pending: "Out",
  returned: "Returned",
  markReturned: "Mark as returned",
  markPending: "Mark as not returned",
  remove: "Delete this record",
  empty: "Nothing is lent out",
  summary: (pending, total) => `${pending} still out of ${total}`,
  livePreview: (item, quantity, borrower) => `Will add: ${item} ×${quantity} → ${borrower}`,
  liveNeedMore: "Keep typing quantity and borrower, e.g. Projector, 1, Alex",
};
