/**
 * Applies Canadian cash rounding rules to a cash amount.
 *
 * In Canada, cash transactions are rounded to the nearest 5 cents because the penny
 * has been eliminated. This function calculates the rounded amount and the difference
 * between the original and rounded values.
 *
 * Rounding rules based on the last digit of the cents:
 *   - 1 or 2 → round down to nearest 0.00
 *   - 3 or 4 → round up to nearest 0.05
 *   - 6 or 7 → round down to nearest 0.05
 *   - 8 or 9 → round up to nearest 0.10
 *   - 0 or 5 → remain unchanged
 *
 * @param amount - The original amount in dollars (can include cents).
 * @returns An object containing:
 *   - `rounded`: The amount rounded according to Canadian cash rules.
 */
export function applyCanadianCashRounding(amount: number): number {
  const lastCentDigit = Math.round(amount * 100) % 10;

  let rounded = amount;

  if ([1, 2].includes(lastCentDigit)) {
    rounded = Math.floor(amount * 20) / 20; // round down to .00
  } else if ([3, 4].includes(lastCentDigit)) {
    rounded = Math.ceil(amount * 20) / 20; // round up to .05
  } else if ([6, 7].includes(lastCentDigit)) {
    rounded = Math.floor(amount * 20) / 20; // round down to .05
  } else if ([8, 9].includes(lastCentDigit)) {
    rounded = Math.ceil(amount * 10) / 10; // round up to .10
  }

  return +rounded.toFixed(2);
}
