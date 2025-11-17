import { LedgerAccounts, LedgerDirections } from "../src/models/ledger";
import {
  TransactionStates,
  TransactionTypes,
  PaymentMethods,
  LineItem,
  TransactionType,
} from "../src/models/transactions";
import { TransactionManager } from "../src/services/transactionManager";
import { formatDateYYYYMMDD } from "../src/utils/date";

describe("TransactionManager", () => {
  let service: TransactionManager;
  let sampleItem: LineItem;
  let sampleItem2: LineItem;

  // Initialize a new TransactionManager before each test
  beforeEach(() => {
    service = new TransactionManager(); // defaults to DRAFT
    sampleItem = {
      itemId: "item1",
      description: "Test item",
      price: 10,
      qty: 2,
    };
    sampleItem2 = {
      itemId: "item2",
      description: "Test item",
      price: 12.34,
      qty: 3,
    };
  });

  describe("constructor", () => {
    it("constructor initializes with default transaction when none is provided", () => {
      const service = new TransactionManager();

      expect(service.transaction).toBeDefined();
      expect(service.transaction.id).toBeDefined(); // random UUID
      expect(service.transaction.type).toBe(TransactionTypes.SALE);
      expect(service.transaction.state).toBe(TransactionStates.DRAFT);
      expect(service.transaction.cashRoundingApplied).toBe(false);
      expect(service.transaction.items).toEqual([]);
      expect(service.transaction.subtotalBeforeTax).toBe(0);
      expect(service.transaction.totalBeforeRounding).toBe(0);
      expect(service.transaction.roundedCashAmount).toBe(0);
      expect(service.transaction.roundingDifference).toBe(0);
      expect(service.transaction.paymentMethod).toBe(PaymentMethods.CARD);
      expect(service.transaction.createdAt).toBe(
        formatDateYYYYMMDD(new Date())
      );
    });

    it("constructor copies the transaction if provided", () => {
      const originalTransaction = {
        id: "31353GR-R147G-123",
        type: TransactionTypes.REFUND,
        state: TransactionStates.CALCULATED,
        cashRoundingApplied: true,
        items: [sampleItem],
        subtotalBeforeTax: 10,
        totalBeforeRounding: 10,
        roundedCashAmount: 10,
        roundingDifference: 0,
        paymentMethod: PaymentMethods.CASH,
        createdAt: "2025-11-16",
      };

      const service = new TransactionManager(originalTransaction);

      expect(service.transaction).toEqual(originalTransaction);

      // ensure a shallow copy (different locations in memory)
      expect(service.transaction).not.toBe(originalTransaction);
    });
  });

  describe("addItem", () => {
    it("throws an error if transaction is not in DRAFT state", () => {
      service.transaction.state = TransactionStates.POSTED;

      expect(() => service.addItem(sampleItem)).toThrow();
      expect(service.transaction.items.length).toBe(0);
    });

    it("successful item adding", () => {
      service.transaction.state = TransactionStates.DRAFT;

      service.addItem(sampleItem);
      expect(service.transaction.items.length).toBe(1);
    });
  });

  describe("calculateTotals", () => {
    it("throws an error if transaction is not in DRAFT state", () => {
      service.transaction.state = TransactionStates.POSTED;

      expect(() => service.calculateTotals()).toThrow();
    });

    it("successful total calculation of item", () => {
      service.transaction.state = TransactionStates.DRAFT;

      service.addItem(sampleItem);
      service.calculateTotals();

      expect(service.transaction.subtotalBeforeTax).toBe(20);
      expect(service.transaction.totalBeforeRounding).toBe(20);
      expect(service.transaction.state).toBe(TransactionStates.CALCULATED);
    });

    it("successful total calculation of multiple items", () => {
      service.transaction.state = TransactionStates.DRAFT;

      service.addItem(sampleItem);
      service.addItem(sampleItem2);
      service.addItem(sampleItem2);
      service.calculateTotals();

      expect(service.transaction.subtotalBeforeTax).toBe(94.04);
      expect(service.transaction.totalBeforeRounding).toBe(94.04);
    });
  });

  describe("applyCashRounding", () => {
    it("throws an error if transaction is not in CALCULATED state", () => {
      service.transaction.state = TransactionStates.POSTED;

      expect(() => service.applyCashRounding()).toThrow();
    });

    it("throws an error if payment method is not CASH", () => {
      service.transaction.state = TransactionStates.CALCULATED;
      service.transaction.paymentMethod = PaymentMethods.CARD;

      expect(() => service.applyCashRounding()).toThrow();
    });

    it("successful cash rounding", () => {
      service.transaction.state = TransactionStates.CALCULATED;
      service.transaction.paymentMethod = PaymentMethods.CASH;
      service.transaction.totalBeforeRounding = 10.02;

      service.applyCashRounding();

      expect(service.transaction.roundedCashAmount).toBe(10.0);
      expect(service.transaction.roundingDifference).toBe(0.02);
      expect(service.transaction.state).toBe(TransactionStates.CALCULATED);

      expect(service.transaction.totalBeforeRounding).toBe(10.02);
    });

    it("rounding difference with gain", () => {
      service.transaction.state = TransactionStates.CALCULATED;
      service.transaction.paymentMethod = PaymentMethods.CASH;
      service.transaction.totalBeforeRounding = 10.03;

      service.applyCashRounding();

      expect(service.transaction.roundedCashAmount).toBe(10.05);
      expect(service.transaction.roundingDifference).toBe(-0.02);
      expect(service.transaction.state).toBe(TransactionStates.CALCULATED);
    });

    it("rounding difference with loss", () => {
      service.transaction.state = TransactionStates.CALCULATED;
      service.transaction.paymentMethod = PaymentMethods.CASH;
      service.transaction.totalBeforeRounding = 10.07;

      service.applyCashRounding();

      expect(service.transaction.roundedCashAmount).toBe(10.05);
      expect(service.transaction.roundingDifference).toBe(0.02);
      expect(service.transaction.state).toBe(TransactionStates.CALCULATED);
    });

    it("specific rounding difference examples 1", () => {
      service.transaction.state = TransactionStates.CALCULATED;
      service.transaction.paymentMethod = PaymentMethods.CASH;
      service.transaction.totalBeforeRounding = 14.56;

      service.applyCashRounding();

      expect(service.transaction.roundedCashAmount).toBe(14.55);
      expect(service.transaction.roundingDifference).toBe(0.01);
      expect(service.transaction.state).toBe(TransactionStates.CALCULATED);
    });

    it("specific rounding difference examples 2", () => {
      service.transaction.state = TransactionStates.CALCULATED;
      service.transaction.paymentMethod = PaymentMethods.CASH;
      service.transaction.totalBeforeRounding = 3.36;

      service.applyCashRounding();

      expect(service.transaction.roundedCashAmount).toBe(3.35);
      expect(service.transaction.roundingDifference).toBe(0.01);
      expect(service.transaction.state).toBe(TransactionStates.CALCULATED);
    });
  });

  describe("post", () => {
    const setupTransaction = (
      type: TransactionType,
      totalBeforeRounding: number
    ) => {
      service.transaction.state = TransactionStates.CALCULATED;
      service.transaction.type = type;
      service.transaction.totalBeforeRounding = totalBeforeRounding;
      service.transaction.paymentMethod = PaymentMethods.CASH;
    };

    const testLedgerEntries = () => {
      const entries = service.post();
      expect(entries).toHaveLength(3);

      const cashEntry = entries.find(
        (entry) => entry.account === LedgerAccounts.CASH_DRAWER
      );
      const salesEntry = entries.find(
        (entry) => entry.account === LedgerAccounts.SALES
      );
      const roundingEntry = entries.find(
        (entry) => entry.account === LedgerAccounts.ROUNDING_GAIN_LOSS
      );

      expect(cashEntry).toBeDefined();
      expect(salesEntry).toBeDefined();
      expect(roundingEntry).toBeDefined();

      // Cash drawer direction based on SALE/REFUND
      if (service.transaction.type === TransactionTypes.SALE) {
        expect(cashEntry!.direction).toBe(LedgerDirections.DEBIT);
        expect(salesEntry!.direction).toBe(LedgerDirections.CREDIT);
      } else {
        expect(cashEntry!.direction).toBe(LedgerDirections.CREDIT);
        expect(salesEntry!.direction).toBe(LedgerDirections.DEBIT);
      }

      expect(cashEntry!.amount).toBe(service.transaction.roundedCashAmount);
      expect(salesEntry!.amount).toBe(service.transaction.totalBeforeRounding);

      // Rounding gain/loss direction
      if (service.transaction.type === TransactionTypes.SALE) {
        expect(roundingEntry!.direction).toBe(
          service.transaction.roundingDifference > 0
            ? LedgerDirections.DEBIT
            : LedgerDirections.CREDIT
        );
      } else {
        expect(roundingEntry!.direction).toBe(
          service.transaction.roundingDifference > 0
            ? LedgerDirections.CREDIT
            : LedgerDirections.DEBIT
        );
      }

      expect(roundingEntry!.amount).toBe(
        Math.abs(service.transaction.roundingDifference)
      );

      // Ledger balancing: total debits should equal total credits
      const totalDebits = entries
        .filter((entry) => entry.direction === LedgerDirections.DEBIT)
        .reduce((sum, entry) => sum + entry.amount, 0);

      const totalCredits = entries
        .filter((entry) => entry.direction === LedgerDirections.CREDIT)
        .reduce((sum, entry) => sum + entry.amount, 0);

      expect(totalDebits).toBeCloseTo(totalCredits, 2);

      // Transaction state updated
      expect(service.transaction.state).toBe(TransactionStates.POSTED);
      expect(service.transaction.postedAt).toBeDefined();
    };

    it("throws an error if state is not in CALCULATED", () => {
      service.transaction.state = TransactionStates.DRAFT;

      expect(() => service.post()).toThrow();
    });

    it("throws an error for an invalid total", () => {
      service.transaction.state = TransactionStates.CALCULATED;
      service.transaction.totalBeforeRounding = -2;

      expect(() => service.post()).toThrow();
    });

    it("throws an error for unrounded totals", () => {
      service.transaction.state = TransactionStates.CALCULATED;
      service.transaction.totalBeforeRounding = 20.23;
      service.transaction.paymentMethod = PaymentMethods.CASH;

      expect(() => service.post()).toThrow();
    });

    it("successful SALE with negative roundingDifference (rounded up)", () => {
      setupTransaction(TransactionTypes.SALE, 20.23);
      service.applyCashRounding();
      testLedgerEntries();
    });

    it("successful SALE with positive roundingDifference (rounded down)", () => {
      setupTransaction(TransactionTypes.SALE, 20.26);
      service.applyCashRounding();
      testLedgerEntries();
    });

    it("successful REFUND with positive roundingDifference (rounded down)", () => {
      setupTransaction(TransactionTypes.REFUND, 15.07);
      service.applyCashRounding();
      testLedgerEntries();
    });

    it("successful REFUND with negative roundingDifference (rounded up)", () => {
      setupTransaction(TransactionTypes.REFUND, 15.04);
      service.applyCashRounding();
      testLedgerEntries();
    });
  });

  describe("cancel", () => {
    it("throws an error if state is not DRAFT or CALCULATED", () => {
      service.transaction.state = TransactionStates.POSTED;

      expect(() => service.cancel()).toThrow();
    });

    it("successful cancel of transaction from CALCULATED", () => {
      service.transaction.state = TransactionStates.CALCULATED;

      service.cancel();

      expect(service.transaction.state).toBe(TransactionStates.CANCELLED);
    });

    it("successful cancel of transaction from DRAFT", () => {
      service.transaction.state = TransactionStates.DRAFT;

      service.cancel();

      expect(service.transaction.state).toBe(TransactionStates.CANCELLED);
    });
  });

  describe("example tests", () => {
    it("multiple items sale", () => {
      service.transaction.type = TransactionTypes.SALE;
      service.transaction.state = TransactionStates.CALCULATED;
      service.transaction.paymentMethod = PaymentMethods.CASH;
      service.transaction.totalBeforeRounding = 14.56;

      service.applyCashRounding();

      expect(service.transaction.roundedCashAmount).toBe(14.55);
      expect(service.transaction.roundingDifference).toBe(0.01);

      const entries = service.post();

      const salesEntry = entries.find(
        (e) => e.account === LedgerAccounts.SALES
      );
      expect(salesEntry!.amount).toBe(14.56);

      const cashEntry = entries.find(
        (entry) => entry.account === LedgerAccounts.CASH_DRAWER
      );
      expect(cashEntry!.amount).toBe(14.55);

      const roundingEntry = entries.find(
        (entry) => entry.account === LedgerAccounts.ROUNDING_GAIN_LOSS
      );
      expect(roundingEntry!.direction).toBe(LedgerDirections.DEBIT);
    });

    it("partial refund example", () => {
      service.transaction.type = TransactionTypes.REFUND;
      service.transaction.state = TransactionStates.CALCULATED;
      service.transaction.paymentMethod = PaymentMethods.CASH;
      service.transaction.totalBeforeRounding = 3.36;

      service.applyCashRounding();

      expect(service.transaction.roundedCashAmount).toBe(3.35);
      expect(service.transaction.roundingDifference).toBe(0.01);

      const entries = service.post();

      const salesEntry = entries.find(
        (e) => e.account === LedgerAccounts.SALES
      );
      expect(salesEntry!.amount).toBe(3.36);

      const cashEntry = entries.find(
        (entry) => entry.account === LedgerAccounts.CASH_DRAWER
      );
      expect(cashEntry!.amount).toBe(3.35);

      const roundingEntry = entries.find(
        (entry) => entry.account === LedgerAccounts.ROUNDING_GAIN_LOSS
      );
      expect(roundingEntry!.direction).toBe(LedgerDirections.CREDIT);
    });
  });
});
