/** One thing lent out: what it is, how many, and who has it. */
export type BorrowRecord = {
  id: string;
  item: string;
  quantity: number;
  borrower: string;
  /** Ticked once the borrower gave it back. */
  returned: boolean;
  createdAt: number;
  /** When the row was ticked; cleared when it is unticked. */
  returnedAt?: number;
};
