type TransactionType = "SALE" | "REFUND";
type TransactionState = "DRAFT" | "CALCULATED" | "POSTED" | "CANCELLED";
type PaymentMethod = "CASH" | "CARD";

const TransactionTypes = {
  SALE: "SALE" as TransactionType,
  REFUND: "REFUND" as TransactionType,
};

const TransactionStates = {
  DRAFT: "DRAFT" as TransactionState,
  CALCULATED: "CALCULATED" as TransactionState,
  POSTED: "POSTED" as TransactionState,
  CANCELLED: "CANCELLED" as TransactionState,
};

const PaymentMethods = {
  CASH: "CASH" as PaymentMethod,
  CARD: "CARD" as PaymentMethod,
};

interface LineItem {
  itemId: string;
  description: string;
  price: number; // before tax, per unit
  qty: number;
}

interface Transaction {
  id: string;
  type: TransactionType;
  state: TransactionState;
  cashRoundingApplied: boolean;
  parentTransactionId?: string | null; // for refunds referencing an original sale

  items: LineItem[];

  subtotalBeforeTax: number;
  totalBeforeRounding: number;

  paymentMethod: PaymentMethod;
  roundedCashAmount: number; // actual cash paid/refunded
  roundingDifference: number; // totalBeforeRounding - roundedCashAmount

  createdAt: string;
  postedAt?: string | null;
}

export type { TransactionType };
export { TransactionTypes, TransactionStates, PaymentMethods };
export type { LineItem, Transaction };
