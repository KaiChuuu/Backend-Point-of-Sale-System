import {
  type Transaction,
  type LineItem,
  TransactionTypes,
  TransactionStates,
  PaymentMethods,
} from "../models/transactions";
import {
  type LedgerEntry,
  LedgerAccounts,
  LedgerDirections,
} from "../models/ledger";
import { formatDateYYYYMMDD } from "../utils/date";
import { applyCanadianCashRounding } from "../utils/rounding";

export class TransactionManager {
  transaction: Transaction;

  /**
   * Creates a new Transaction instance.
   *
   * If a `Transaction` object is provided, it clones the object and uses it
   * as the initial state. Otherwise, it initializes a new transaction with
   * default values:
   *   - `id`: random UUID
   *   - `type`: 'SALE'
   *   - `state`: 'DRAFT'
   *   - `items`: empty array
   *   - `subtotalBeforeTax`, `totalBeforeRounding`, `roundedCashAmount`, `roundingDifference`: 0
   *   - `paymentMethod`: 'CASH'
   *   - `createdAt`: The date string (e.g., "YYYY-MM-DD")
   *
   * @param transaction Optional Transaction object to initialize from.
   */
  constructor(transaction?: Transaction) {
    if (transaction) {
      this.transaction = { ...transaction };
    } else {
      this.transaction = {
        id: crypto.randomUUID(),
        type: TransactionTypes.SALE,
        state: TransactionStates.DRAFT,
        cashRoundingApplied: false,
        items: [],
        subtotalBeforeTax: 0,
        totalBeforeRounding: 0,
        roundedCashAmount: 0,
        roundingDifference: 0,
        paymentMethod: PaymentMethods.CARD,
        createdAt: formatDateYYYYMMDD(new Date()),
      };
    }
  }

  /**
   * Adds a line item to the transaction.
   *
   * This method can only be called when the transaction is in the `DRAFT` state.
   * If the transaction is in any other state, an error is thrown that includes
   * the current state for easier debugging.
   *
   * @param item The `LineItem` object to add to the transaction.
   * @throws {Error} If the transaction is not in the `DRAFT` state.
   */
  addItem(item: LineItem) {
    if (this.transaction.state !== TransactionStates.DRAFT) {
      throw new Error(
        `Cannot add items: transaction is in state "${this.transaction.state}", must be DRAFT.`
      );
    }

    this.transaction.items.push(item);
  }

  /**
   * Calculates the subtotalBeforeTax and totalBeforeRounding for the current transaction.
   *
   * This method computes:
   *   - `subtotalBeforeTax`: sum of (price × quantity) for all line items
   *   - `totalBeforeRounding`: currently identical to `subtotalBeforeTax` (taxes ignored)
   *
   * After calculation, the transaction state is updated to `CALCULATED`.
   *
   * @throws {Error} If the transaction is not in the `DRAFT` state.
   */
  calculateTotals() {
    if (this.transaction.state !== TransactionStates.DRAFT) {
      throw new Error(
        `Cannot calculate totals: transaction is in state "${this.transaction.state}", must be DRAFT.`
      );
    }

    let subtotalBeforeTax = this.transaction.items.reduce(
      (sum, item) => sum + item.price * item.qty,
      0
    );

    subtotalBeforeTax = +subtotalBeforeTax.toFixed(2);

    this.transaction.subtotalBeforeTax = subtotalBeforeTax;
    this.transaction.totalBeforeRounding = subtotalBeforeTax; // Ignoring tax
    this.transaction.state = TransactionStates.CALCULATED;
  }

  /**
   * Applies Canadian cash rounding to the transaction's total.
   *
   * This method:
   *  1. Ensures the transaction is in the CALCULATED state.
   *  2. Ensures the payment method is CASH (rounding is only applied to cash transactions).
   *  3. Uses `applyCanadianCashRounding()` to compute the rounded total based on Canadian
   *     5-cent rounding rules.
   *  4. Stores the rounded cash amount on the transaction.
   *  5. Computes and stores the rounding difference:
   *        roundingDifference = totalBeforeRounding - roundedCashAmount
   *     (rounded to 2 decimal places to avoid floating-point errors).
   *
   * Rounding difference interpretation:
   *  - Positive: business receives *less* cash than system total (loss).
   *  - Negative: business receives *more* cash than system total (gain).
   *
   * @throws Error if the transaction is not in the CALCULATED state.
   * @throws Error if the payment method is not CASH.
   */
  applyCashRounding() {
    if (this.transaction.state !== TransactionStates.CALCULATED) {
      throw new Error(
        `Cannot apply cash rounding: transaction is in state "${this.transaction.state}", must be CALCULATED.`
      );
    }
    if (this.transaction.paymentMethod !== PaymentMethods.CASH) {
      throw new Error(
        `Cannot apply cash rounding: payment method is "${this.transaction.paymentMethod}", must be CASH.`
      );
    }

    const rounded = applyCanadianCashRounding(
      this.transaction.totalBeforeRounding
    );

    this.transaction.roundedCashAmount = rounded;
    this.transaction.roundingDifference = +(
      this.transaction.totalBeforeRounding - this.transaction.roundedCashAmount
    ).toFixed(2);
    this.transaction.cashRoundingApplied = true;
  }

  /**
   * Posts the current transaction to the ledger and generates corresponding ledger entries.
   *
   * This method performs several validations before posting:
   * 1. Ensures the transaction is in the CALCULATED state.
   * 2. Ensures the totalBeforeRounding is greater than 0.
   * 3. For cash payments, ensures cash rounding has been applied.
   *
   * Posting behavior depends on the transaction type:
   * - SALE:
   *   - CASH_DRAWER is debited by the rounded cash amount.
   *   - SALES is credited by the total before rounding.
   *   - ROUNDING_GAIN_LOSS captures the rounding difference.
   * - REFUND:
   *   - Reverses the SALE logic:
   *     - CASH_DRAWER is credited.
   *     - SALES is debited.
   *     - ROUNDING_GAIN_LOSS captures the rounding difference.
   *
   * After posting, the transaction state is updated to POSTED and a timestamp is recorded.
   *
   * @returns {LedgerEntry[]} An array of ledger entries representing the financial impact of the transaction.
   * @throws {Error} If the transaction state is not CALCULATED.
   * @throws {Error} If the totalBeforeRounding is less than or equal to 0.
   * @throws {Error} If cash rounding has not been applied for a CASH payment.
   */
  post(): LedgerEntry[] {
    // Validate state
    if (this.transaction.state !== TransactionStates.CALCULATED) {
      throw new Error(
        `Cannot post: transaction is in state "${this.transaction.state}", must be CALCULATED.`
      );
    }
    // Validate totals
    if (this.transaction.totalBeforeRounding <= 0) {
      throw new Error("Total before rounding must be greater than 0.");
    }
    // Validate rounding
    if (
      this.transaction.paymentMethod === PaymentMethods.CASH &&
      !this.transaction.cashRoundingApplied
    ) {
      throw new Error("Cash rounding must be applied before posting.");
    }

    // Create ledger entry for SALE or REFUND.
    const entries: LedgerEntry[] = [];
    if (this.transaction.type === TransactionTypes.SALE) {
      entries.push(
        {
          transactionId: this.transaction.id,
          account: LedgerAccounts.CASH_DRAWER,
          direction: LedgerDirections.DEBIT,
          amount: this.transaction.roundedCashAmount,
        },
        {
          transactionId: this.transaction.id,
          account: LedgerAccounts.SALES,
          direction: LedgerDirections.CREDIT,
          amount: this.transaction.totalBeforeRounding,
        },
        {
          transactionId: this.transaction.id,
          account: LedgerAccounts.ROUNDING_GAIN_LOSS,
          direction:
            this.transaction.roundingDifference > 0
              ? LedgerDirections.DEBIT
              : LedgerDirections.CREDIT,
          amount: Math.abs(this.transaction.roundingDifference),
        }
      );
    } else if (this.transaction.type === TransactionTypes.REFUND) {
      entries.push(
        {
          transactionId: this.transaction.id,
          account: LedgerAccounts.CASH_DRAWER,
          direction: LedgerDirections.CREDIT,
          amount: this.transaction.roundedCashAmount,
        },
        {
          transactionId: this.transaction.id,
          account: LedgerAccounts.SALES,
          direction: LedgerDirections.DEBIT,
          amount: this.transaction.totalBeforeRounding,
        },
        {
          transactionId: this.transaction.id,
          account: LedgerAccounts.ROUNDING_GAIN_LOSS,
          direction:
            this.transaction.roundingDifference > 0
              ? LedgerDirections.CREDIT
              : LedgerDirections.DEBIT,
          amount: Math.abs(this.transaction.roundingDifference),
        }
      );
    }

    this.transaction.state = TransactionStates.POSTED;
    this.transaction.postedAt = formatDateYYYYMMDD(new Date());

    return entries;
  }

  /**
   * Cancels the current transaction.
   *
   * Only transactions in the DRAFT or CALCULATED states can be cancelled.
   * If the transaction is in any other state, an error is thrown.
   *
   * After successful cancellation, the transaction state is updated to CANCELLED.
   *
   * @throws {Error} If the transaction state is not DRAFT or CALCULATED.
   */
  cancel() {
    if (
      ![TransactionStates.DRAFT, TransactionStates.CALCULATED].includes(
        this.transaction.state
      )
    )
      throw new Error(
        `Cannot cancel: transaction is in state "${this.transaction.state}", must be DRAFT or CALCULATED.`
      );

    this.transaction.state = TransactionStates.CANCELLED;
  }
}
