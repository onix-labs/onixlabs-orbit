/**
 * Reads a budget limit as typed: empty for no limit, otherwise a number above zero.
 * @param text What was typed.
 * @returns Returns the limit, `undefined` for none, or `NaN` when it is not a limit.
 */
export function readLimit(text: string): number | undefined {
  const trimmed: string = text.trim();
  if (trimmed === '') {
    return undefined;
  }
  const value: number = Number(trimmed);
  return Number.isFinite(value) && value > 0 ? value : Number.NaN;
}
