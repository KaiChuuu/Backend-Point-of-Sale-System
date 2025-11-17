type LedgerDirection = "DEBIT" | "CREDIT";
type LedgerAccount = "CASH_DRAWER" | "SALES" | "ROUNDING_GAIN_LOSS";

const LedgerDirections = {
  DEBIT: "DEBIT" as LedgerDirection,
  CREDIT: "CREDIT" as LedgerDirection,
};

const LedgerAccounts = {
  CASH_DRAWER: "CASH_DRAWER" as LedgerAccount,
  SALES: "SALES" as LedgerAccount,
  ROUNDING_GAIN_LOSS: "ROUNDING_GAIN_LOSS" as LedgerAccount,
};

interface LedgerEntry {
  transactionId: string;
  account: LedgerAccount;
  amount: number; // positive number in dollars or cents
  direction: LedgerDirection;
}

export type { LedgerEntry };
export { LedgerAccounts, LedgerDirections };
