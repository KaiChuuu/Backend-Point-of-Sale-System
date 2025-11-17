import { getDailySummary } from "../src/services/summary";
import type { Transaction } from "../src/models/transactions";
import type { LedgerEntry } from "../src/models/ledger";

describe("getDailySummary", () => {
  it("daily summary example (sales + refund)", () => {
    const date = "2025-11-16";

    const transactions: Transaction[] = [
      {
        id: "sale1",
        type: "SALE",
        state: "POSTED",
        cashRoundingApplied: true,
        paymentMethod: "CASH",
        items: [
          { itemId: "A", description: "Item A", price: 10, qty: 1 },
          { itemId: "B", description: "Item B", price: 4.56, qty: 1 },
        ],
        subtotalBeforeTax: 14.56,
        totalBeforeRounding: 14.56,
        roundedCashAmount: 14.55,
        roundingDifference: 0.01, // loss
        createdAt: date + "T09:00:00",
        postedAt: date + "T10:00:00",
      },
      {
        id: "refund1",
        type: "REFUND",
        state: "POSTED",
        cashRoundingApplied: true,
        paymentMethod: "CASH",
        parentTransactionId: "sale1",
        items: [{ itemId: "C", description: "Item C", price: 3.36, qty: 1 }],
        subtotalBeforeTax: 3.36,
        totalBeforeRounding: 3.36,
        roundedCashAmount: 3.35,
        roundingDifference: 0.01, // gain
        createdAt: date + "T11:00:00",
        postedAt: date + "T12:00:00",
      },
    ];

    const ledgerEntries: LedgerEntry[] = [
      // SALE ledger
      {
        transactionId: "sale1",
        account: "CASH_DRAWER",
        direction: "DEBIT",
        amount: 14.55,
      },
      {
        transactionId: "sale1",
        account: "SALES",
        direction: "CREDIT",
        amount: 14.56,
      },
      {
        transactionId: "sale1",
        account: "ROUNDING_GAIN_LOSS",
        direction: "DEBIT",
        amount: 0.01,
      },
      // REFUND ledger
      {
        transactionId: "refund1",
        account: "CASH_DRAWER",
        direction: "CREDIT",
        amount: 3.35,
      },
      {
        transactionId: "refund1",
        account: "SALES",
        direction: "DEBIT",
        amount: 3.36,
      },
      {
        transactionId: "refund1",
        account: "ROUNDING_GAIN_LOSS",
        direction: "CREDIT",
        amount: 0.01,
      },
    ];

    const summary = getDailySummary(transactions, ledgerEntries, date);

    expect(summary.totalSalesBeforeRounding).toBeCloseTo(14.56);
    expect(summary.totalRefundsBeforeRounding).toBeCloseTo(3.36);
    expect(summary.netSystemAmount).toBeCloseTo(11.2);

    expect(summary.cashInOutNet).toBeCloseTo(11.2); // 14.55 - 3.35
    expect(summary.expectedCashInDrawerChange).toBeCloseTo(11.2); // should match cashInOutNet
    expect(summary.cashInOutNet).toBeCloseTo(
      summary.expectedCashInDrawerChange
    );

    expect(summary.saleRoundingDifferenceTotal).toBeCloseTo(0.01);
    expect(summary.refundRoundingDifferenceTotal).toBeCloseTo(0.01);
    expect(summary.totalRoundingImpact).toBeCloseTo(0); // sale + refund rounding difference
  });
});
