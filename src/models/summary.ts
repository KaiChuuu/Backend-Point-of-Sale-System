interface DailySummary {
  date: string;
  totalSalesBeforeRounding: number;
  totalRefundsBeforeRounding: number;
  netSystemAmount: number;
  cashInOutNet: number; // net movement in CASH_DRAWER
  saleRoundingDifferenceTotal: number;
  refundRoundingDifferenceTotal: number;
  totalRoundingImpact: number; // sale + refund rounding
  expectedCashInDrawerChange: number; // should match cashInOutNet
}

export type { DailySummary };
