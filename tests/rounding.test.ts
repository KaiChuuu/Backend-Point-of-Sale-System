import { applyCanadianCashRounding } from "../src/utils/rounding";

describe("Rounding", () => {
  it("doesn't round amounts ending in 0, and 5", () => {
    expect(applyCanadianCashRounding(10.0)).toBe(10.0);
    expect(applyCanadianCashRounding(10.05)).toBe(10.05);
  });

  it("rounds amounts ending in 1, and 2 down to 0.00", () => {
    expect(applyCanadianCashRounding(10.01)).toBe(10.0);
    expect(applyCanadianCashRounding(10.02)).toBe(10.0);
  });

  it("rounds amounts ending in 3, and 4 down to 0.05", () => {
    expect(applyCanadianCashRounding(10.03)).toBe(10.05);
    expect(applyCanadianCashRounding(10.04)).toBe(10.05);
  });

  it("rounds amounts ending in 6, and 7 down to 0.05", () => {
    expect(applyCanadianCashRounding(10.06)).toBe(10.05);
    expect(applyCanadianCashRounding(10.07)).toBe(10.05);
  });

  it("rounds amounts ending in 8, and 9 down to 0.10", () => {
    expect(applyCanadianCashRounding(10.08)).toBe(10.1);
    expect(applyCanadianCashRounding(10.09)).toBe(10.1);
  });

  it("handing larger values", () => {
    expect(applyCanadianCashRounding(104.38)).toBe(104.4);
    expect(applyCanadianCashRounding(1030.19)).toBe(1030.2);
    expect(applyCanadianCashRounding(10300.29)).toBe(10300.3);
  });

  it("handing edge case values", () => {
    expect(applyCanadianCashRounding(99.99)).toBe(100.0);
    expect(applyCanadianCashRounding(0.01)).toBe(0);
    expect(applyCanadianCashRounding(7.8)).toBe(7.8);
  });
});
