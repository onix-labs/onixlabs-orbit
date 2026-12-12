/**
 * Reads a price as typed: a number of dollars, zero or more.
 * @param text What was typed.
 * @returns Returns the price, or `NaN` when it is not one.
 */
export function readPrice(text: string): number {
  const trimmed: string = text.trim();
  const value: number = trimmed === '' ? Number.NaN : Number(trimmed);
  return Number.isFinite(value) && value >= 0 && value <= 10_000 ? value : Number.NaN;
}
