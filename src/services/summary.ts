import type { DailySummary } from "../models/summary";
import type { LedgerEntry } from "../models/ledger";
import type { Transaction } from "../models/transactions";

/**
 * Generates a daily summary of transactions and ledger entries for a specific date.
 *
 * This function aggregates sales, refunds, cash movements, and rounding differences
 * to produce key metrics for the day.
 *
 * @param transactions - Array of all transactions (sales and refunds).
 * @param ledgerEntries - Array of all ledger entries corresponding to transactions.
 * @param date - The date string (e.g., "YYYY-MM-DD") to filter transactions and ledger entries.
 * @returns A `DailySummary` object containing:
 *   - `date`: The date of the summary.
 *   - `totalSalesBeforeRounding`: Sum of all sales totals before rounding.
 *   - `totalRefundsBeforeRounding`: Sum of all refund totals before rounding.
 *   - `netSystemAmount`: Net system amount (sales minus refunds).
 *   - `cashInOutNet`: Net movement in the CASH_DRAWER account.
 *   - `saleRoundingDifferenceTotal`: Total rounding differences from sales.
 *   - `refundRoundingDifferenceTotal`: Total rounding differences from refunds.
 *   - `totalRoundingImpact`: Combined rounding impact from sales and refunds.
 *   - `expectedCashInDrawerChange`: Expected net change in cash drawer based on rounded amounts.
 *
 * Notes:
 * - Only transactions with `postedAt` matching the specified date are included.
 * - Ledger entries are filtered to only include those linked to the daily transactions.
 * - Rounding differences and cash drawer movements are calculated according to transaction types.
 */
export function getDailySummary(
  transactions: Transaction[],
  ledgerEntries: LedgerEntry[],
  date: string
): DailySummary {
  // Filter transactions for the given date
  const dailyTransactions = transactions.filter((transaction) =>
    transaction.postedAt?.startsWith(date)
  );

  // Filter ledger entries for the given date
  const dailyLedger = ledgerEntries.filter((ledger) =>
    dailyTransactions.some(
      (transaction) => transaction.id === ledger.transactionId
    )
  );

  // Sum of all sales totals before rounding for the day
  const totalSalesBeforeRounding = dailyTransactions
    .filter((transaction) => transaction.type === "SALE")
    .reduce((sum, transaction) => sum + transaction.totalBeforeRounding, 0);

  // Sum of all refund totals before rounding for the day
  const totalRefundsBeforeRounding = dailyTransactions
    .filter((transaction) => transaction.type === "REFUND")
    .reduce((sum, transaction) => sum + transaction.totalBeforeRounding, 0);

  // Net system amount for the day
  const netSystemAmount = totalSalesBeforeRounding - totalRefundsBeforeRounding;

  // Calculate net cash movement in CASH_DRAWER
  const cashInOutNet = dailyLedger
    .filter((ledger) => ledger.account === "CASH_DRAWER")
    .reduce((sum, ledger) => {
      return ledger.direction === "DEBIT"
        ? sum + ledger.amount
        : sum - ledger.amount;
    }, 0);

  // Total rounding difference from all sales for the day
  const saleRoundingDifferenceTotal = dailyTransactions
    .filter((transaction) => transaction.type === "SALE")
    .reduce((sum, transaction) => sum + transaction.roundingDifference, 0);

  // Total rounding difference from all refunds for the day
  const refundRoundingDifferenceTotal = dailyTransactions
    .filter((transaction) => transaction.type === "REFUND")
    .reduce((sum, transaction) => sum + transaction.roundingDifference, 0);

  // Net rounding impact (losses - gains)
  const totalRoundingImpact = dailyTransactions.reduce((sum, t) => {
    return t.type === "SALE"
      ? sum + t.roundingDifference
      : sum - t.roundingDifference;
  }, 0);

  // Expected cash drawer change based on transaction rounded amounts
  const expectedCashInDrawerChange = dailyTransactions.reduce((sum, t) => {
    return t.type === "SALE"
      ? sum + t.roundedCashAmount
      : sum - t.roundedCashAmount;
  }, 0);

  return {
    date,
    totalSalesBeforeRounding,
    totalRefundsBeforeRounding,
    netSystemAmount,
    cashInOutNet,
    saleRoundingDifferenceTotal,
    refundRoundingDifferenceTotal,
    totalRoundingImpact,
    expectedCashInDrawerChange,
  };
}
